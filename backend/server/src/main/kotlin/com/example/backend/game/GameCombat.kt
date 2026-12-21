package com.example.backend.game

import com.example.backend.models.Card

import kotlinx.serialization.Serializable

@Serializable
data class CombatEvent(
    val attackerId: String,
    val targetId: String,
    val speed: Int,
    val hitAtMs: Int,
    val damage: Int,
    val targetHpAfter: Int
)

data class Combatant(val id: String, val ownerId: Int, val card: Card, val hp: Int)
data class CombatResolution(val remainingHp: Map<String, Int>, val events: List<CombatEvent>)

fun combatSpeed(card: Card): Int =
    if (card.unitType == "ARTILLERY") 0 else card.speed.coerceAtLeast(0)


fun effectiveDamage(attacker: Card, target: Card): Int {
    if (attacker.attack <= 0) return 0
    if (attacker.unitType != "AIRCRAFT") return attacker.attack
    return when (target.unitType) {
        "AIRCRAFT" -> attacker.attack
        "INFANTRY" -> attacker.attack / 2
        "ARMOR", "ARTILLERY" -> 0
        else -> 0
    }
}


fun resolveSpeedCombat(
    combatants: List<Combatant>,
    orders: Map<String, String>
): CombatResolution {
    require(combatants.map { it.id }.distinct().size == combatants.size)
    val byId = combatants.associateBy { it.id }
    val hp = combatants.associate { it.id to it.hp }.toMutableMap()
    val events = mutableListOf<CombatEvent>()
    val maxSpeed = combatants.maxOfOrNull { combatSpeed(it.card) }?.coerceAtLeast(1) ?: 1

    combatants.groupBy { combatSpeed(it.card) }.toSortedMap(reverseOrder()).forEach { (speed, group) ->
        val strikes = group.mapNotNull { attacker ->
            if (hp.getValue(attacker.id) <= 0) return@mapNotNull null
            val target = orders[attacker.id]?.let { byId[it] } ?: return@mapNotNull null
            if (target.ownerId == attacker.ownerId || hp.getValue(target.id) <= 0) return@mapNotNull null
            val damage = effectiveDamage(attacker.card, target.card)
            if (damage <= 0) null else Triple(attacker, target, damage)
        }
        val total = mutableMapOf<String, Int>()
        strikes.forEach { (_, target, damage) -> total[target.id] = (total[target.id] ?: 0) + damage }
        total.forEach { (id, damage) -> hp[id] = (hp.getValue(id) - damage).coerceAtLeast(0) }
        val hitAt = if (speed == 0) 1600 else 300 + ((maxSpeed - speed).toLong() * 1000 / maxSpeed).toInt()
        strikes.forEach { (attacker, target, damage) ->
            events.add(CombatEvent(attacker.id, target.id, speed, hitAt, damage, hp.getValue(target.id)))
        }
    }
    return CombatResolution(hp.toMap(), events)
}
