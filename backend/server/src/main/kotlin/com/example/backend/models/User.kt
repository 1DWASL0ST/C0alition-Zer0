package com.example.backend.models

import org.jetbrains.exposed.sql.ReferenceOption
import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.javatime.datetime

data class User(val id: Int?=null,val email: String?=null,val username: String?=null,val passwordHash: String?=null,val role: String?=null)

