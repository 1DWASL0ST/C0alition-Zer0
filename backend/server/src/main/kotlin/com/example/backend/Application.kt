package com.example.backend

import com.example.backend.routes.cardRoutes
import com.example.backend.database.Postgres
import com.example.backend.routes.authRoutes
import com.example.backend.routes.chatRoutes
import com.example.backend.routes.friendsRoutes
import com.example.backend.routes.friendsWsRoutes
import com.example.backend.routes.friendshipsRoutes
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
import io.lettuce.core.RedisClient
import io.ktor.server.websocket.*
import kotlin.time.Duration.Companion.seconds
import io.lettuce.core.api.StatefulRedisConnection
import com.example.backend.services.RedisEvents

fun getEnv(key: String): String {
    return System.getenv(key) ?: error("Переменная $key не задана")
}

val jwtSecret = getEnv("JWT_SECRET")
val redisClient = RedisClient.create("redis://redis:6379")
val redisPubConnection: StatefulRedisConnection<String, String> = redisClient.connect()
val redisEvents = RedisEvents(redisClient, redisPubConnection)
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

    install(WebSockets) {
        pingPeriod = 15.seconds
        timeout = 15.seconds
        maxFrameSize = Long.MAX_VALUE
        masking = false
    }

    routing {
        get("/") {
            call.respondText("Coalition0 Server is running!")
        }
        chatRoutes(jwtService, redisEvents)
        friendsWsRoutes(jwtService, redisEvents)
        cardRoutes()
        authRoutes(jwtService)

        authenticate("auth-jwt") {
            friendsRoutes()
            friendshipsRoutes(redisEvents)
        }
    }
}