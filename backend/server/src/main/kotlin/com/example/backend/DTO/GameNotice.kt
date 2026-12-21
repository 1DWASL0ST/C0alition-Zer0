package com.example.backend.DTO

import kotlinx.serialization.Serializable
import com.example.backend.models.Card
import com.example.backend.game.CombatEvent

@Serializable
data class GameNotice(val type: String, val message: String)

