package com.example.backend.models

import kotlinx.serialization.Serializable

@Serializable
data class Card(
    val id: String,
    val name: String,
    val attack: Int,
    val hp: Int,
    val people: Int,
    val fuel: Int,
    val role: String = "UNIT",
    val positions: List<String> = listOf("FRONT", "REAR"),
    val bypass: Boolean = false,
    val speed: Int = 0,
    val unitType: String = "INFANTRY",
    val faction: String = "WPRA",
    val support: Boolean = false,
    val description: String = ""
)

