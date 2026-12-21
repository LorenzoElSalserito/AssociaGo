// B-31 (TRD-REL-009): the JRE bundled in the packages is verified before extraction.
//
// The archive must match the SHA-256 published by Adoptium twice, from two hosts: the
// assets API (api.adoptium.net) and the .sha256.txt next to the binary (GitHub releases).
// ASSOCIAGO_JRE_SHA256 can pin an exact archive as a third check. Any mismatch, missing
// checksum or wrong size fails the build before anything is unpacked.
'use strict'

const crypto = require('crypto')
const fs = require('fs')

const SHA256 = /^[0-9a-f]{64}$/

function assetsUrl({ javaVersion, platform, arch }) {
  const query = new URLSearchParams({ architecture: arch, image_type: 'jre', os: platform, vendor: 'eclipse' })
  return `https://api.adoptium.net/v3/assets/latest/${javaVersion}/hotspot?${query}`
}

/** Picks the JRE package for the target from the Adoptium assets answer. */
function selectJreAsset(assets, { platform, arch }) {
  if (!Array.isArray(assets)) throw new Error('Risposta Adoptium non valida: attesa una lista di asset.')
  const match = assets.find(
    (asset) =>
      asset?.binary?.image_type === 'jre' &&
      asset.binary.os === platform &&
      asset.binary.architecture === arch &&
      asset.binary.package?.link
  )
  if (!match) throw new Error(`Nessun JRE Adoptium per ${platform}-${arch}.`)
  const pkg = match.binary.package
  const checksum = String(pkg.checksum || '').toLowerCase()
  if (!SHA256.test(checksum)) throw new Error(`Checksum SHA-256 assente o non valido per ${pkg.name || pkg.link}.`)
  return {
    release: match.release_name,
    name: pkg.name,
    link: pkg.link,
    checksumLink: pkg.checksum_link || null,
    checksum,
    size: Number.isInteger(pkg.size) ? pkg.size : null
  }
}

/** Reads the hash from a "<sha256>  <file name>" checksum file. */
function parseChecksumFile(text) {
  const first = String(text || '').trim().split(/\s+/)[0]?.toLowerCase()
  if (!SHA256.test(first || '')) throw new Error('File .sha256.txt senza un hash SHA-256 valido.')
  return first
}

function sha256File(file) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    fs.createReadStream(file)
      .on('error', reject)
      .on('data', (chunk) => hash.update(chunk))
      .on('end', () => resolve(hash.digest('hex')))
  })
}

/**
 * Throws unless the archive matches every expected hash and, when known, the size.
 * `expected` is a list of { source, sha256 } from independent sources.
 */
async function verifyArchive(file, { expected, size }) {
  const sources = (expected || []).filter((entry) => entry && entry.sha256)
  if (sources.length === 0) throw new Error('Nessun checksum con cui verificare il JRE.')
  const actualSize = fs.statSync(file).size
  if (size != null && actualSize !== size) {
    throw new Error(`Dimensione del JRE inattesa: ${actualSize} byte invece di ${size}.`)
  }
  const actual = await sha256File(file)
  for (const { source, sha256 } of sources) {
    if (actual !== String(sha256).toLowerCase()) {
      throw new Error(`SHA-256 del JRE diverso da ${source}: atteso ${sha256}, calcolato ${actual}.`)
    }
  }
  return actual
}

module.exports = { assetsUrl, selectJreAsset, parseChecksumFile, sha256File, verifyArchive }
