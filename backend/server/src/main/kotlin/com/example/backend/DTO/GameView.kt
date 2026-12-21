package com.example.backend.DTO

import kotlinx.serialization.Serializable
import com.example.backend.models.Card
import com.example.backend.game.CombatEvent

@Serializable
data class GameView(
    val type: String = "STATE",
    val matchId: String,
    val revision: Long,
    val phase: String,
    val deadline: Long,
    val serverNow: Long,
    val possession: Int,
    val attempt: Int,
    val attackerId: Int,
    val initialAttack: Int,
    val initialDefence: Int,
    val you: GamePlayerView,
    val opponent: GamePlayerView,
    val catalog: List<Card>,
    val history: List<String>,
    val winnerId: Int? = null,
    val reason: String = "",
    val battleId: Int = 0,
    val combatEvents: List<CombatEvent> = emptyList(),
    val training: Boolean = false
)

