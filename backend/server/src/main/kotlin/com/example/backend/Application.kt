package com.example.backend

import com.example.backend.routes.cardRoutes
import com.example.backend.database.Postgres
import com.example.backend.routes.authRoutes
import com.example.backend.routes.friendsRoutes
import com.example.backend.services.JwtService
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*

fun getEnv(key: String): String {
    return System.getenv(key) ?: error("Переменная $key не задана")
}

val jwtSecret = getEnv("JWT_SECRET")

fun main() {
    embeddedServer(Netty, port = 8080, host = "0.0.0.0") {
        module()
    }.start(wait = true)
}

// Эта функция настраивает проверку токенов
fun Application.configureSecurity(jwtService: JwtService) {
    install(Authentication) {
        jwt("auth-jwt") {
            realm = "Access to protected routes"
            verifier(jwtService.verifier)

            validate { credential ->
                println("DEBUG: Токен расшифрован. userId = ${credential.payload.getClaim("userId").asString()}")
                if (credential.payload.getClaim("userId").asString() != null) {
                    JWTPrincipal(credential.payload)
                } else {
                    null
                }
            }
            challenge { _, _ ->
                println("DEBUG: Сработал challenge! Токен не прошел проверку (401).")
                call.respond(io.ktor.http.HttpStatusCode.Unauthorized, mapOf("error" to "Invalid or expired token"))
            }
        }
    }
}

fun Application.module() {
    install(ContentNegotiation) {
        json()
    }

    Postgres.init()

    val jwtService = JwtService(secret = jwtSecret)
    configureSecurity(jwtService)

    routing {
        get("/") {
            call.respondText("Coalition0 Server is running!")
        }

        cardRoutes()
        authRoutes(jwtService)
        friendsRoutes()
    }
}