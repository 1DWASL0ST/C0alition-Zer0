package com.example.backend.services

import com.auth0.jwt.JWT
import com.auth0.jwt.JWTVerifier
import com.auth0.jwt.algorithms.Algorithm
import java.util.Date

class JwtService(
    private val secret: String,
    private val issuer: String = "C0",
    private val audience: String = "C0Client",
    private val expirationMs: Long = 604800000 // 7 дней
) {
    private val algorithm = Algorithm.HMAC256(secret)

    // Для проверки токенов в Ktor
    val verifier: JWTVerifier = JWT.require(algorithm)
        .withIssuer(issuer)
        .withAudience(audience)
        .build()
    fun verifyAccessToken(token: String): String? {
        return try {
            val decoded = verifier.verify(token)
            decoded.getClaim("userId").asString()
        } catch (e: Exception) {
            null
        }
    }
    // Для генерации нового токена
    fun generateToken(userId: String, username: String): String {
        return JWT.create()
            .withSubject(username)
            .withClaim("userId", userId)
            .withIssuer(issuer)
            .withAudience(audience)
            .withExpiresAt(Date(System.currentTimeMillis() + expirationMs))
            .sign(algorithm)
    }
}