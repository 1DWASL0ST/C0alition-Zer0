package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class DeckRequest(val name: String, val cards: List<DeckEntry>, val version: Long? = null)

