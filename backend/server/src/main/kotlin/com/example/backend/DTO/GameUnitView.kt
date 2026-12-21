package com.example.backend.DTO

import kotlinx.serialization.Serializable
import com.example.backend.models.Card
import com.example.backend.game.CombatEvent

@Serializable
data class GameUnitView(val id: String, val cardId: String, val slot: String, val hp: Int)

