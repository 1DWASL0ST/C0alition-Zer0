package com.example.backend.services

import com.example.backend.DTO.*
import com.example.backend.repositories.DeckRepository
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.UUID

class DeckService(private val repository: DeckRepository, private val catalog: CardCatalog, private val validator: DeckValidator) {
    private fun id(value: String): String = try { UUID.fromString(value).toString() } catch(e: IllegalArgumentException) { throw ApiException(HttpStatusCode.BadRequest,"Неверный id колоды") }
    suspend fun list(owner: Int)=withContext(Dispatchers.IO) { repository.list(owner) }
    suspend fun save(owner: Int, key: String?, request: DeckRequest): DeckView {
        validator.validate(request,catalog.load())
        return withContext(Dispatchers.IO) { repository.save(owner,key?.let(::id),request) }
    }
    suspend fun select(owner: Int,key: String): DeckView {
        val normalized=id(key)
        val deck=list(owner).firstOrNull { it.id==normalized } ?: throw ApiException(HttpStatusCode.NotFound,"Колода не найдена")
        validator.validate(DeckRequest(deck.name,deck.cards),catalog.load())
        return withContext(Dispatchers.IO) { repository.select(owner,normalized) }
    }
    suspend fun delete(owner: Int,key: String)=withContext(Dispatchers.IO) { repository.delete(owner,id(key)) }
    suspend fun selected(owner: Int): Map<String,Int> {
        val deck=list(owner).firstOrNull { it.selected } ?: throw ApiException(HttpStatusCode.Conflict,"Создайте и выберите колоду")
        validator.validate(DeckRequest(deck.name,deck.cards),catalog.load())
        return deck.cards.associate { it.cardId to it.count }
    }
}
