package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class DeckView(val id: String, val name: String, val cards: List<DeckEntry>, val selected: Boolean, val version: Long)

