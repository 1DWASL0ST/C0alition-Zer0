package com.example.backend.routes

import com.example.backend.game.*
import com.example.backend.services.GameService
import com.example.backend.models.Card
import com.example.backend.DTO.*

import com.example.backend.services.JwtService
import kotlin.test.*

class JwtServiceTest {
 @Test fun issuedTokenReturnsUserId() {
  val jwt=JwtService("local-functional-test-secret-only")
  assertEquals("77",jwt.verifyAccessToken(jwt.generateToken("77","player")))
 }
 @Test fun mismatchedConfigurationIsRejected() {
  val token=JwtService("local-functional-test-secret-only").generateToken("77","player")
  assertNull(JwtService("different-test-secret").verifyAccessToken(token))
  assertNull(JwtService("local-functional-test-secret-only",issuer="other").verifyAccessToken(token))
  assertNull(JwtService("local-functional-test-secret-only",audience="other").verifyAccessToken(token))
 }
 @Test fun expiredAndMalformedTokensAreRejected() {
  val jwt=JwtService("local-functional-test-secret-only")
  assertNull(jwt.verifyAccessToken("not-a-token"))
  assertNull(jwt.verifyAccessToken(JwtService("local-functional-test-secret-only",expirationMs=-60_000).generateToken("77","player")))
 }
}
