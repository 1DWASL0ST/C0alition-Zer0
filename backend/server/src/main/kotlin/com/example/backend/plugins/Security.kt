package com.example.backend.plugins

import com.example.backend.services.JwtService
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.response.*
import io.ktor.http.HttpStatusCode
import com.example.backend.DTO.ApiError

fun Application.configureSecurity(jwt: JwtService) {
    install(Authentication) {
        jwt("auth-jwt") {
            realm="Access to protected routes"
            verifier(jwt.verifier)
            validate { credential ->
                if(credential.payload.getClaim("userId").asString()?.toIntOrNull()!=null)JWTPrincipal(credential.payload) else null
            }
            challenge { _,_ ->call.respond(HttpStatusCode.Unauthorized,ApiError("Invalid or expired token")) }
        }
    }
}
