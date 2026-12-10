import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  contentSecurityPolicy,
  securityHeaders,
  strictTransportSecurity,
} from '../../../build/securityHeaders'

const htaccess = readFileSync(
  resolve(import.meta.dirname, '../../../../backend/public/.htaccess'),
  'utf8',
)

describe('Sicherheits Header', () => {
  it('erlauben nur eigene Quellen und keine Inline Skripte', () => {
    expect(contentSecurityPolicy).toContain("default-src 'self'")
    expect(contentSecurityPolicy).toContain("script-src 'self'")
    expect(contentSecurityPolicy).toContain("frame-ancestors 'none'")
    expect(contentSecurityPolicy).not.toContain('unsafe')
    expect(contentSecurityPolicy).not.toContain('http')
    expect(contentSecurityPolicy).not.toContain('*')
  })

  it('stehen im Server genauso wie in der Vorschau', () => {
    for (const [name, value] of Object.entries(securityHeaders)) {
      expect(htaccess).toContain(`Header always set ${name} "${value}"`)
    }
    expect(htaccess).toContain(
      `Header always set Strict-Transport-Security "${strictTransportSecurity}"`,
    )
  })

  it('leitet die API an Symfony und alles andere an die App', () => {
    expect(htaccess).toContain('RewriteRule ^api(/|$) index.php [L]')
    expect(htaccess).toContain('RewriteRule ^ index.html [L]')
  })
})
