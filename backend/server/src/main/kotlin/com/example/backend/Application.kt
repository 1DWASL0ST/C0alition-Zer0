package com.example.backend

import com.example.backend.database.*
import com.example.backend.repositories.*
import com.example.backend.services.*
import com.example.backend.routes.*
import com.example.backend.plugins.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.auth.*
import io.ktor.server.websocket.*
import io.lettuce.core.RedisClient
import io.lettuce.core.api.StatefulRedisConnection
import kotlin.time.Duration.Companion.seconds

fun getEnv(key: String): String = System.getenv(key) ?: error("Переменная $key не задана")

val jwtSecret=getEnv("JWT_SECRET")
val redisClient: RedisClient by lazy { RedisClient.create(System.getenv("REDIS_URL") ?: "redis://redis:6379") }
val redisPubConnection: StatefulRedisConnection<String,String> by lazy { redisClient.connect() }
val redisEvents: RedisEvents by lazy { RedisEvents(redisClient,redisPubConnection) }

fun main() {
    embeddedServer(Netty,port=8080,host="0.0.0.0") { module() }.start(wait=true)
}

fun Application.module() {
    install(ContentNegotiation) { json() }
    configureErrors()
    Postgres.init()
    val connections=SqlConnections()
    val jwt=JwtService(secret=jwtSecret)
    configureSecurity(jwt)
    install(WebSockets) {
        pingPeriod=15.seconds
        timeout=15.seconds
        maxFrameSize=8192
        masking=false
    }
    val repository=CardRepository()
    val validator=CardValidator()
    val catalog=CardCatalog(repository,validator)
    val decks=DeckService(DeckRepository(connections),catalog,DeckValidator())
    val cards=CardService(repository,validator,UserRepository(connections))
    val auth=AuthService(UserRepository(connections),jwt)
    configureGame(jwt,catalog,decks)
    routing {
        get("/") { call.respondText("Coalition0 Server is running!") }
        chatRoutes(jwt,redisEvents)
        friendsWsRoutes(jwt,redisEvents)
        cardRoutes(cards)
        authRoutes(auth)
        authenticate("auth-jwt") {
            deckRoutes(decks)
            friendsRoutes()
            friendshipsRoutes(redisEvents)
        }
    }
}
