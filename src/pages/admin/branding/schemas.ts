// Mirrors the API's checks, so mistakes show beside the field
import { z } from 'zod'

const lines = (text: string) => text.split('\n').map(l => l.trim()).filter(Boolean)
export const hostList = (text: string) => text.split(/[\s,]+/).map(h => h.trim().toLowerCase()).filter(Boolean)

// Blank means inherited
const blankOr = (test: (v: string) => boolean, message: string) =>
  z.string().trim().refine(v => !v || test(v), message)
const colour = blankOr(v => /^#[0-9a-fA-F]{6}$/.test(v), 'Use a hex colour, e.g. #1a56db')
const httpsLink = blankOr(v => /^https:\/\/\S+$/.test(v) && URL.canParse(v), 'Use a link starting with https://')

export const brandingSchema = z.object({
  tenantName: z.string().trim().max(256),
  primaryColor: colour,
  secondaryColor: colour,
  fontFamily: z.string(),
  logoWhiteOnDark: z.boolean().nullable(),
  loginHeadline: z.string().trim().max(80),
  loginMessage: z.string().trim().max(240),
  highlights: z.string()
    .refine(v => lines(v).length <= 4, 'Up to 4 highlights')
    .refine(v => lines(v).every(l => l.length <= 90), 'Keep each highlight to 90 characters'),
  supportEmail: blankOr(v => z.string().email().safeParse(v).success, 'Enter an email address'),
  termsUrl: httpsLink,
  privacyUrl: httpsLink,
})
export type BrandingValues = z.infer<typeof brandingSchema>
export const highlightLines = lines

export const linkSchema = z.object({
  brandCode: z.string().trim().toLowerCase()
    .refine(v => !v || /^[a-z0-9-]{2,64}$/.test(v), '2 to 64 letters, numbers or hyphens'),
  hosts: z.string()
    .refine(v => hostList(v).length <= 10, 'Up to 10 entries')
    .refine(v => new Set(hostList(v)).size === hostList(v).length, 'Remove the repeated entry')
    .refine(v => hostList(v).every(h => h.length <= 253 && /^([a-z0-9.-]+|\[[0-9a-f:]+\])$/.test(h)),
      'Domains or IP addresses only, without https://, ports or paths'),
})
export type LinkValues = z.infer<typeof linkSchema>
