package com.example.backend.routes

import com.example.backend.models.Card
import com.example.backend.services.*
import io.ktor.http.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*

fun Route.cardRoutes(service: CardService) {
    get("/api/cards") { call.respond(service.list()) }
    authenticate("auth-jwt") {
        post("/api/cards") {
            val owner=call.principal<JWTPrincipal>()?.payload?.getClaim("userId")?.asString()?.toIntOrNull() ?: throw ApiException(HttpStatusCode.Unauthorized,"Необходим вход")
            call.respond(HttpStatusCode.Created,service.create(owner,call.receive<Card>()))
        }
        delete("/api/cards/{id}") {
            val owner=call.principal<JWTPrincipal>()?.payload?.getClaim("userId")?.asString()?.toIntOrNull() ?: throw ApiException(HttpStatusCode.Unauthorized,"Необходим вход")
            service.delete(owner,call.parameters["id"]!!);call.respond(HttpStatusCode.NoContent)
        }
    }
}
