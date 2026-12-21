package com.example.backend.DTO

import kotlinx.serialization.Serializable
import com.example.backend.models.Card
import com.example.backend.game.CombatEvent

@Serializable
data class GamePlayerView(
    val userId: Int,
    val score: Int,
    val people: Int,
    val fuel: Int,
    val attack: Double,
    val defence: Double,
    val units: List<GameUnitView>,
    val reserve: Map<String, Int>,
    val discarded: Int,
    val orders: Map<String, String>
)

