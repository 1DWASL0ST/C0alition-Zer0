package com.example.backend.game

import com.example.backend.models.Card
import kotlin.random.Random

internal class BattleMatch(val id: String, val a: BattlePlayer, val b: BattlePlayer, val training: Boolean = false) {
    val first = if (Random.nextBoolean()) a.id else b.id
    var overtimeFirst: Int? = null
    var possession = 1
    var attempt = 1
    var attacker = first
    var phase = "DEPLOY"
    var deadline = System.currentTimeMillis() + 30_000
    var revision = 1L
    var initialAttack = 0
    var initialDefence = 0
    var winner: Int? = null
    var reason = ""
    var battleId = 0
    var combatEvents: List<CombatEvent> = emptyList()
    var pendingHp: Map<String, Int> = emptyMap()
    val history = mutableListOf("Матч начался. Первым атакует игрок $first")
    fun players() = listOf(a, b)
    fun player(id: Int) = players().first { it.id == id }
    fun other(id: Int) = players().first { it.id != id }
    fun note(text: String) { history.add(text); if (history.size > 40) history.removeAt(0) }
}

