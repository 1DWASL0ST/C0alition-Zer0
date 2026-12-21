package com.example.backend.routes

import com.example.backend.DTO.*
import com.example.backend.services.AuthService
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*

fun Route.authRoutes(service: AuthService) {
    post("/api/register") { call.respond(HttpStatusCode.Created,service.register(call.receive<RegisterRequest>())) }
    post("/api/login") { call.respond(service.login(call.receive<LoginRequest>())) }
}
