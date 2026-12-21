package com.example.backend.services

import com.auth0.jwt.JWT
import com.auth0.jwt.JWTVerifier
import com.auth0.jwt.algorithms.Algorithm
import java.util.Date


class JwtService(
    private val secret: String,
    private val issuer: String = "C0",
    private val audience: String = "C0Client",
    private val expirationMs: Long = 604800000
) {
    private val algorithm = Algorithm.HMAC256(secret)
    val verifier: JWTVerifier = JWT.require(algorithm)
        .withIssuer(issuer).withAudience(audience).build()

    fun verifyAccessToken(token: String): String? = try {
        verifier.verify(token).getClaim("userId").asString()
    } catch (e: Exception) { null }

    fun generateToken(userId: String, username: String): String = JWT.create()
        .withSubject(username).withClaim("userId", userId)
        .withIssuer(issuer).withAudience(audience)
        .withExpiresAt(Date(System.currentTimeMillis() + expirationMs))
        .sign(algorithm)
}
