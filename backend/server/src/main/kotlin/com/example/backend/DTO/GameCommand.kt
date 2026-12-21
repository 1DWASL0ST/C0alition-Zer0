package com.example.backend.DTO

import kotlinx.serialization.Serializable
import com.example.backend.models.Card
import com.example.backend.game.CombatEvent

@Serializable
data class GameCommand(
    val type: String,
    val revision: Long? = null,
    val cardId: String? = null,
    val unitId: String? = null,
    val targetId: String? = null,
    val slot: String? = null
)

