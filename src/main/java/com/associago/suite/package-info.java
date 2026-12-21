/**
 * Suite channel with LibrePM (contract 0.7 §Suite, owner decision of 2026-12-17): discovery on the same PC,
 * pairing with a one-time code, the read API ({@code /api/suite/v1}), events with an outbox and an inbox, and the
 * adoption wizard that turns the other app's records into "Complete the data" proposals. Each app works alone:
 * nothing here runs until an administrator pairs the association. Only references {id, code, label, state}
 * cross the boundary, never tax codes, birth dates, contact details, IBANs or health data.
 */
package com.associago.suite;
