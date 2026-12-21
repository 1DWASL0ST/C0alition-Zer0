package com.example.backend.services

import com.example.backend.models.Card
import com.example.backend.DTO.*
import com.example.backend.game.*
import io.ktor.server.websocket.*
import io.ktor.websocket.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.util.UUID
import kotlin.math.max
import kotlin.random.Random

class GameService(
    private val catalog: List<Card> = starterCards(),
    private val deployMs: Long = 30_000,
    private val ordersMs: Long = 15_000,
    private val deckLoader: suspend (Int) -> Map<String,Int> = { catalog.associate { it.id to if(it.role == "UNIT") 4 else 1 } }
) {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val mutex = Mutex()
    private val cards = catalog.associateBy { it.id }
    private val engine = BattleEngine(catalog,deployMs,ordersMs)
    private val sockets = mutableMapOf<Int, DefaultWebSocketServerSession>()
    private val waiting = linkedSetOf<Int>()
    private val queuedDecks = mutableMapOf<Int,Map<String,Int>>()
    private val matches = mutableMapOf<String, BattleMatch>()
    private val byUser = mutableMapOf<Int, String>()
    private val disconnectedAt = mutableMapOf<Int, Long>()
    private val slots = (0..3).map { "F$it" } + (0..3).map { "R$it" } + listOf("G", "S")

    init {
        scope.launch {
            while (isActive) {
                delay(200)
                mutex.withLock {
                    val now = System.currentTimeMillis()
                    matches.values.filter { it.phase != "FINISHED" }.toList().forEach { m ->
                        val lost = m.players().filter {
                            disconnectedAt[it.id]?.let { at -> now - at >= 60_000 } == true
                        }
                        if (lost.isNotEmpty()) {
                            finish(m, if (lost.size == 2) null else m.other(lost.first().id).id,
                                "Истекло время переподключения")
                        } else if (now >= m.deadline && (!m.training || m.phase == "RESOLVING")) {
                            when (m.phase) {
                                "DEPLOY" -> beginOrders(m)
                                "ORDERS" -> resolve(m)
                                "RESOLVING" -> completeBattle(m)
                            }
                            m.revision++
                            broadcast(m)
                        }
                    }
                    matches.values.filter { it.phase == "FINISHED" && now > it.deadline + 300_000 }
                        .toList().forEach { m ->
                            matches.remove(m.id)
                            m.players().forEach { if (byUser[it.id] == m.id) byUser.remove(it.id) }
                        }
                }
            }
        }
    }

    fun close() { scope.cancel() }

    suspend fun connect(id: Int, socket: DefaultWebSocketServerSession) = mutex.withLock {
        val previous = sockets.put(id, socket)
        previous?.takeIf { it !== socket }?.let {
            it.outgoing.trySend(Frame.Close(CloseReason(CloseReason.Codes.NORMAL, "Another connection")))
        }
        disconnectedAt.remove(id)
        val match = byUser[id]?.let { matches[it] }
        if (match != null) sendState(match, id) else notice(id, "IDLE", "Нажмите поиск")
    }

    suspend fun disconnect(id: Int, socket: DefaultWebSocketServerSession) = mutex.withLock {
        if (sockets[id] === socket) {
            sockets.remove(id)
            waiting.remove(id)
            queuedDecks.remove(id)
            if (byUser.containsKey(id)) disconnectedAt[id] = System.currentTimeMillis()
        }
    }

    suspend fun command(id: Int, socket: DefaultWebSocketServerSession, text: String) = mutex.withLock {
        if (sockets[id] !== socket) return@withLock
        try {
            val cmd = json.decodeFromString<GameCommand>(text)
            when (cmd.type) {
                "TRAIN" -> {
                    val old = byUser[id]?.let { matches[it] }
                    check(old == null || old.training || old.phase == "FINISHED") { "Сначала завершите сетевой матч" }
                    val chosenDeck = deckLoader(id)
                    if (old?.training == true) matches.remove(old.id)
                    waiting.remove(id)
                    queuedDecks.remove(id)
                    val botId = if (id == Int.MIN_VALUE) Int.MIN_VALUE + 1 else Int.MIN_VALUE
                    val m = BattleMatch(UUID.randomUUID().toString(), BattlePlayer(id,catalog,chosenDeck), BattlePlayer(botId,catalog), true)
                    m.attacker = id
                    m.history.clear(); m.note("Тренировка: противник не двигается и не атакует")
                    m.a.people = 100; m.a.fuel = 100
                    listOf(m.b).forEach { p ->
                        p.people = 100; p.fuel = 100
                        val picks = (listOf("F0","F1","F2").shuffled() + listOf("R0","R1").shuffled())
                        picks.forEach { slot ->
                            val c = catalog.filter { it.role == "UNIT" && validSlot(it,slot) && (p.reserve[it.id] ?: 0)>0 }.randomOrNull()
                            if(c != null) {
                                p.units.add(BattleUnit(UUID.randomUUID().toString(),c.id,slot,c.hp))
                                p.reserve[c.id] = p.reserve.getValue(c.id)-1
                            }
                        }
                    }
                    m.deadline = System.currentTimeMillis() + 86_400_000
                    matches[m.id]=m; byUser[id]=m.id
                    broadcast(m)
                }
                "FIND" -> {
                    val old = byUser[id]?.let { matches[it] }
                    if (old != null && old.phase != "FINISHED") { sendState(old, id); return@withLock }
                    val chosenDeck = deckLoader(id)
                    byUser.remove(id)
                    waiting.remove(id)
                    queuedDecks[id] = chosenDeck
                    val peer = waiting.firstOrNull { it != id && sockets.containsKey(it) }
                    if (peer == null) {
                        waiting.add(id); notice(id, "SEARCHING", "Поиск соперника…")
                    } else {
                        waiting.remove(peer)
                        val m = BattleMatch(UUID.randomUUID().toString(), BattlePlayer(peer, catalog, queuedDecks.remove(peer)), BattlePlayer(id, catalog, queuedDecks.remove(id)))
                        m.deadline = System.currentTimeMillis() + deployMs
                        matches[m.id] = m; byUser[id] = m.id; byUser[peer] = m.id
                        broadcast(m)
                    }
                }
                "CANCEL" -> { waiting.remove(id); queuedDecks.remove(id); notice(id, "IDLE", "Поиск отменён") }
                "STATE" -> byUser[id]?.let { matches[it] }?.let { sendState(it, id) }
                else -> {
                    val m = byUser[id]?.let { matches[it] } ?: error("Матч не найден")
                    if (cmd.type == "LEAVE") {
                        if (m.phase != "FINISHED") finish(m, if(m.training) null else m.other(id).id, if(m.training) "Тренировка завершена" else "Соперник сдался")
                        byUser.remove(id); notice(id, "IDLE", "Вы вышли из матча")
                        return@withLock
                    }
                    check(m.phase != "FINISHED") { "Матч завершён" }
                    check(m.training || System.currentTimeMillis() < m.deadline) { "Время фазы истекло" }
                    check(cmd.revision == m.revision) { "Состояние изменилось. Повторите действие" }
                    val p = m.player(id)
                    when (cmd.type) {
                        "TRAIN_ORDERS" -> {
                            check(m.training && m.phase == "DEPLOY") { "Недоступно сейчас" }
                            m.phase = "ORDERS"
                        }
                        "TRAIN_PREP" -> {
                            check(m.training && m.phase == "ORDERS") { "Недоступно сейчас" }
                            m.phase = "DEPLOY"; p.orders.clear()
                        }
                        "TRAIN_ATTACK" -> {
                            check(m.training && m.phase == "ORDERS") { "Недоступно сейчас" }
                            check(p.orders.isNotEmpty()) { "Сначала назначьте цели" }
                            m.b.orders.clear()
                            resolve(m)
                        }
                        "DEPLOY" -> {
                            check(m.phase == "DEPLOY") { "Сейчас нельзя выставлять карты" }
                            val card = cards[cmd.cardId] ?: error("Карта не найдена")
                            val slot = cmd.slot ?: error("Не указан слот")
                            check(validSlot(card, slot)) { "Карта не подходит для позиции" }
                            check(p.units.none { it.slot == slot }) { "Слот занят" }
                            check((p.reserve[card.id] ?: 0) > 0) { "Копий не осталось" }
                            check(p.people >= card.people && p.fuel >= card.fuel) { "Недостаточно ресурсов" }
                            p.people -= card.people; p.fuel -= card.fuel
                            p.reserve[card.id] = p.reserve.getValue(card.id) - 1
                            p.units.add(BattleUnit(UUID.randomUUID().toString(), card.id, slot, card.hp))
                        }
                        "MOVE" -> {
                            check(m.phase == "DEPLOY") { "Перестановка только во время подготовки" }
                            val unit = p.units.firstOrNull { it.id == cmd.unitId } ?: error("Юнит не найден")
                            val slot = cmd.slot ?: error("Не указан слот")
                            check(validSlot(cards.getValue(unit.cardId), slot)) { "Недопустимая позиция" }
                            check(p.units.none { it.slot == slot }) { "Слот занят" }
                            unit.slot = slot
                        }
                        "ORDER" -> {
                            check(m.phase == "ORDERS") { "Сейчас нельзя назначать цели" }
                            val unit = p.units.firstOrNull { it.id == cmd.unitId } ?: error("Юнит не найден")
                            if (cmd.targetId == null) p.orders.remove(unit.id) else {
                                val enemy = m.other(id)
                                val target = enemy.units.firstOrNull { it.id == cmd.targetId } ?: error("Цель не найдена")
                                check(canAttack(unit, target, enemy)) { "Цель прикрыта или юнит не атакует" }
                                p.orders[unit.id] = target.id
                            }
                        }
                        else -> error("Неизвестная команда")
                    }
                    m.revision++; broadcast(m)
                }
            }
        } catch (e: CancellationException) { throw e }
        catch (e: Exception) { notice(id, "ERROR", e.message ?: "Ошибка команды") }
    }

    private fun validSlot(c: Card, slot: String)=engine.validSlot(c,slot)
    private fun attack(p: BattlePlayer)=engine.attack(p)
    private fun defence(p: BattlePlayer)=engine.defence(p)
    private fun canAttack(u: BattleUnit,target: BattleUnit,enemy: BattlePlayer)=engine.canAttack(u,target,enemy)
    private fun beginOrders(m: BattleMatch)=engine.beginOrders(m)
    private fun resolve(m: BattleMatch)=engine.resolve(m)
    private fun completeBattle(m: BattleMatch)=engine.completeBattle(m)
    private fun finish(m: BattleMatch,winner: Int?,reason: String) { engine.finish(m,winner,reason);broadcast(m) }
    private fun view(p: BattlePlayer, owner: Boolean) = GamePlayerView(
        p.id, p.score, p.people, p.fuel, attack(p) / 10.0, defence(p) / 10.0,
        p.units.map { GameUnitView(it.id, it.cardId, it.slot, it.hp) },
        if (owner) p.reserve.toMap() else emptyMap(), p.discarded,
        if (owner) p.orders.toMap() else emptyMap()
    )
    private fun sendState(m: BattleMatch, id: Int) {
        val snapshot = GameView(matchId = m.id, revision = m.revision, phase = m.phase,
            deadline = m.deadline, serverNow = System.currentTimeMillis(), possession = m.possession,
            attempt = m.attempt, attackerId = m.attacker, initialAttack = m.initialAttack,
            initialDefence = m.initialDefence, you = view(m.player(id), true),
            opponent = view(m.other(id), false), catalog = catalog, history = m.history.toList(),
            winnerId = m.winner, reason = m.reason,
            training = m.training, battleId = m.battleId, combatEvents = if (m.phase == "RESOLVING") m.combatEvents else emptyList())
        sockets[id]?.outgoing?.trySend(Frame.Text(json.encodeToString(snapshot)))
    }
    private fun broadcast(m: BattleMatch) { (if(m.training) listOf(m.a) else m.players()).forEach { sendState(m, it.id) } }
    private fun notice(id: Int, type: String, message: String) {
        sockets[id]?.outgoing?.trySend(Frame.Text(json.encodeToString(GameNotice(type, message))))
    }
}

