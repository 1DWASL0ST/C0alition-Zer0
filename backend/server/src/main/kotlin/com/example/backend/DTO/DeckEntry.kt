package com.example.backend.DTO

import kotlinx.serialization.Serializable

@Serializable
data class DeckEntry(val cardId: String, val count: Int)

