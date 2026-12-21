package com.example.backend.services

import com.example.backend.DTO.*
import com.example.backend.game.starterCards
import kotlin.test.*

class DeckValidatorTest {
    private val validator=DeckValidator()
    private val catalog=starterCards()
    private fun request(vararg units: DeckEntry)=DeckRequest("Колода",listOf(DeckEntry("general",1),DeckEntry("special",1))+units)
    @Test fun validComposition() { validator.validate(request(DeckEntry("rifle",4)),catalog) }
    @Test fun fifthCopyRejected() { assertFailsWith<IllegalArgumentException> { validator.validate(request(DeckEntry("rifle",5)),catalog) } }
    @Test fun duplicateIdRejected() { assertFailsWith<IllegalArgumentException> { validator.validate(request(DeckEntry("rifle",1),DeckEntry("rifle",1)),catalog) } }
    @Test fun unknownCardRejected() { assertFails { validator.validate(request(DeckEntry("unknown",1)),catalog) } }
    @Test fun missingGeneralRejected() { assertFails { validator.validate(DeckRequest("Колода",listOf(DeckEntry("rifle",1),DeckEntry("special",1))),catalog) } }
    @Test fun missingSpecialRejected() { assertFails { validator.validate(DeckRequest("Колода",listOf(DeckEntry("rifle",1),DeckEntry("general",1))),catalog) } }
    @Test fun noOrdinaryUnitsRejected() { assertFails { validator.validate(request(),catalog) } }
    @Test fun zeroCopiesRejected() { assertFails { validator.validate(request(DeckEntry("rifle",0)),catalog) } }
    @Test fun blankNameRejected() { assertFails { validator.validate(request(DeckEntry("rifle",1)).copy(name=" "),catalog) } }
}
