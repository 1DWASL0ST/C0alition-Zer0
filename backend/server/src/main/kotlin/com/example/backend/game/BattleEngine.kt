package com.example.backend.game

import com.example.backend.models.Card
import java.util.UUID
import kotlin.random.Random

internal class BattleEngine(private val catalog: List<Card>,private val deployMs: Long,private val ordersMs: Long) {
    private val cards=catalog.associateBy { it.id }
    private val slots=(0..3).map { "F$it" }+(0..3).map { "R$it" }+listOf("G","S")
    fun validSlot(c: Card, slot: String): Boolean {
        if (slot !in slots) return false
        return when (c.role) {
            "GENERAL" -> slot == "G"
            "SPECIAL" -> slot == "S"
            else -> (slot.startsWith("F") && "FRONT" in c.positions) ||
                (slot.startsWith("R") && "REAR" in c.positions)
        }
    }
    fun attack(p: BattlePlayer) = p.units.sumOf { cards.getValue(it.cardId).attack }
    fun defence(p: BattlePlayer) = p.units.sumOf { it.hp }
    fun canAttack(u: BattleUnit, target: BattleUnit, enemy: BattlePlayer): Boolean {
        val c = cards.getValue(u.cardId)
        return effectiveDamage(c, cards.getValue(target.cardId)) > 0 &&
            (c.bypass || target.slot.startsWith("F") || enemy.units.none { it.slot.startsWith("F") })
    }
    fun beginOrders(m: BattleMatch) {
        if (m.attempt == 1) {
            m.initialAttack = attack(m.player(m.attacker))
            m.initialDefence = defence(m.other(m.attacker))
            if (m.initialAttack == 0) { endPossession(m, 0, "Нет атакующих сил"); return }
            if (m.initialDefence == 0) { endPossession(m, 6, "Поле защиты пусто"); return }
        }
        m.phase = "ORDERS"; m.deadline = System.currentTimeMillis() + ordersMs
    }
    fun resolve(m: BattleMatch) {
        val combatants = m.players().flatMap { p ->
            p.units.map { Combatant(it.id, p.id, cards.getValue(it.cardId), it.hp) }
        }
        val orders = m.players().flatMap { it.orders.entries }.associate { it.key to it.value }
        val result = resolveSpeedCombat(combatants, orders)
        m.battleId++
        m.combatEvents = result.events
        m.pendingHp = result.remainingHp
        m.phase = "RESOLVING"
        m.deadline = System.currentTimeMillis() + 2_200
    }
    fun completeBattle(m: BattleMatch) {
        var killed = 0
        m.players().forEach { p ->
            p.units.forEach { it.hp = m.pendingHp[it.id] ?: it.hp }
            val dead = p.units.count { it.hp == 0 }
            p.discarded += dead; killed += dead
            p.units.removeAll { it.hp == 0 }
            p.orders.clear()
        }
        m.pendingHp = emptyMap()
        m.note("Владение ${m.possession}, попытка ${m.attempt}: уничтожено карт $killed")
        if (m.training) {
            if (m.b.units.isEmpty()) finish(m,m.a.id,"Все мишени уничтожены")
            else {
                m.attempt++; m.phase = "DEPLOY"
                m.deadline = System.currentTimeMillis() + 86_400_000
            }
            return
        }
        val decision = decideGamePossession(
            currentAttack = attack(m.player(m.attacker)), initialAttack = m.initialAttack,
            currentDefence = defence(m.other(m.attacker)), initialDefence = m.initialDefence,
            attempt = m.attempt
        )
        if (decision.finished) endPossession(m, decision.points, decision.reason)
        else { m.attempt++; m.phase = "DEPLOY"; m.deadline = System.currentTimeMillis() + deployMs }
    }

    fun endPossession(m: BattleMatch, points: Int, reason: String) {
        m.player(m.attacker).score += points
        m.note("$reason. Игрок ${m.attacker}: +$points")
        if (m.possession == 4 || m.possession == 6) {
            if (m.a.score != m.b.score) {
                finish(m, if (m.a.score > m.b.score) m.a.id else m.b.id, "Матч завершён"); return
            }
            if (m.possession == 6) { finish(m, null, "Ничья после овертайма"); return }
            m.overtimeFirst = if (Random.nextBoolean()) m.a.id else m.b.id
            m.note("Начался овертайм")
        }
        m.possession++
        m.attacker = when (m.possession) {
            2, 4 -> m.other(m.first).id
            3 -> m.first
            5 -> m.overtimeFirst!!
            else -> m.other(m.overtimeFirst!!).id
        }
        m.attempt = 1; m.initialAttack = 0; m.initialDefence = 0
        m.players().forEach { p ->
            p.people = 10; p.fuel = 10; p.orders.clear()
            p.units.forEach { it.hp = cards.getValue(it.cardId).hp }
        }
        m.phase = "DEPLOY"; m.deadline = System.currentTimeMillis() + deployMs
    }
    fun finish(m: BattleMatch, winner: Int?, reason: String) {
        m.phase = "FINISHED"; m.winner = winner; m.reason = reason
        m.deadline = System.currentTimeMillis(); m.revision++; m.note(reason)
    }
}
