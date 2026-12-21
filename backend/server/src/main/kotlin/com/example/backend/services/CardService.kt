package com.example.backend.services

import com.example.backend.models.Card
import com.example.backend.repositories.CardRepository
import com.example.backend.repositories.UserRepository
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class CardService(private val repository: CardRepository, private val validator: CardValidator, private val users: UserRepository) {
    suspend fun list()=repository.list()
    private suspend fun admin(owner: Int) = withContext(Dispatchers.IO) {
        val allowed=users.isAdmin(owner)
        if(!allowed)throw ApiException(HttpStatusCode.Forbidden,"Требуются права ADMIN")
    }
    suspend fun create(owner: Int,card: Card): Card {
        admin(owner);validator.validate(card);repository.create(card);return card
    }
    suspend fun delete(owner: Int,id: String) {
        admin(owner)
        if(!repository.delete(id))throw ApiException(HttpStatusCode.NotFound,"Карта не найдена")
    }
}
