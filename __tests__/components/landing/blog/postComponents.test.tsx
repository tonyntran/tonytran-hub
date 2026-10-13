import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { CustomPostBody } from '@/components/landing/blog/posts/CustomPostBody'
import {
  CUSTOM_POST_KEYS,
  hasCustomPostBody,
} from '@/components/landing/blog/posts/registry'

describe('hasCustomPostBody', () => {
  it('is false when no component key is set', () => {
    expect(hasCustomPostBody(null)).toBe(false)
    expect(hasCustomPostBody(undefined)).toBe(false)
    expect(hasCustomPostBody('')).toBe(false)
  })

  it('is false for an unregistered key so the post falls back to markdown', () => {
    expect(hasCustomPostBody('not-a-real-post')).toBe(false)
  })

  it('is true for every registered key', () => {
    expect(CUSTOM_POST_KEYS.length).toBeGreaterThan(0)
    for (const key of CUSTOM_POST_KEYS) {
      expect(hasCustomPostBody(key)).toBe(true)
    }
  })

  it('registers the Dirty P Week 4 column', () => {
    expect(CUSTOM_POST_KEYS).toContain('dirty-p-week-4')
  })
})

describe('CustomPostBody', () => {
  it('renders nothing for an absent or unknown key', () => {
    const { container: empty } = render(<CustomPostBody componentKey={null} />)
    expect(empty).toBeEmptyDOMElement()

    const { container: unknown } = render(<CustomPostBody componentKey="nope" />)
    expect(unknown).toBeEmptyDOMElement()
  })
})

describe('DirtyPWeek4 column', () => {
  const renderColumn = () => render(<CustomPostBody componentKey="dirty-p-week-4" />)

  it('renders the headline', () => {
    renderColumn()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /The Standings\s*Are\s*Lying\s*To You/i,
    )
  })

  it('scopes all of its styles under a single root class', () => {
    const { container } = renderColumn()
    expect(container.querySelector('.dirtyp-w4')).toBeInTheDocument()
  })

  it('renders the all-play dumbbell row for every team', () => {
    const { container } = renderColumn()
    expect(container.querySelectorAll('.dirtyp-db-row')).toHaveLength(10)
  })

  it('renders a bench-points bar for every team', () => {
    const { container } = renderColumn()
    expect(container.querySelectorAll('.dirtyp-bar-row')).toHaveLength(10)
  })

  it('renders ten power-ranking entries, each with a sparkline', () => {
    const { container } = renderColumn()
    expect(container.querySelectorAll('.dirtyp-rk')).toHaveLength(10)
    expect(container.querySelectorAll('.dirtyp-rk svg')).toHaveLength(10)
  })

  it('ranks Austin Clout Demons first after the trajectory correction', () => {
    const { container } = renderColumn()
    expect(container.querySelector('.dirtyp-rk .dirtyp-rk-name')).toHaveTextContent(
      'Austin Clout Demons',
    )
  })

  it('renders all five game capsules', () => {
    const { container } = renderColumn()
    expect(container.querySelectorAll('.dirtyp-cap')).toHaveLength(5)
  })

  it('exposes a data table alongside each chart for accessibility', () => {
    const { container } = renderColumn()
    // fraud gap, bench report, power-ranking breakdown
    expect(container.querySelectorAll('details table').length).toBeGreaterThanOrEqual(3)
  })

  it('does not single out the author team — this is written for the whole league', () => {
    const { container } = renderColumn()
    expect(container.querySelectorAll('.dirtyp-me')).toHaveLength(0)
    expect(container.querySelectorAll('.dirtyp-tr-mine')).toHaveLength(0)
  })

  it('gives every team label the same classes, Rb1 included', () => {
    const { container } = renderColumn()
    const labels = Array.from(container.querySelectorAll('.dirtyp-team'))
    expect(labels.length).toBeGreaterThan(0)
    const classSets = new Set(labels.map((el) => el.className))
    expect(classSets).toEqual(new Set(['dirtyp-team']))

    const names = Array.from(container.querySelectorAll('.dirtyp-rk-name'))
    expect(new Set(names.map((el) => el.className))).toEqual(new Set(['dirtyp-rk-name']))
  })
})

describe('DirtyPWeek5 column', () => {
  const renderColumn = () => render(<CustomPostBody componentKey="dirty-p-week-5" />)

  it('is registered', () => {
    expect(CUSTOM_POST_KEYS).toContain('dirty-p-week-5')
    expect(hasCustomPostBody('dirty-p-week-5')).toBe(true)
  })

  it('renders the headline', () => {
    renderColumn()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Week 5/i)
  })

  it('scopes all of its styles under a single root class', () => {
    const { container } = renderColumn()
    expect(container.querySelector('.dirtyp-w5')).toBeInTheDocument()
  })

  it('recaps all five games in two paragraphs each', () => {
    const { container } = renderColumn()
    const games = container.querySelectorAll('.dp5-game')
    expect(games).toHaveLength(5)
    games.forEach((game) => expect(game.querySelectorAll('.dp5-game-copy p')).toHaveLength(2))
  })

  it('renders ten power-ranking entries, each with a sparkline and an index bar', () => {
    const { container } = renderColumn()
    expect(container.querySelectorAll('.dp5-pr')).toHaveLength(10)
    expect(container.querySelectorAll('.dp5-pr svg')).toHaveLength(10)
    expect(container.querySelectorAll('.dp5-pr .dp5-field')).toHaveLength(10)
  })

  it('gives every team the good, the bad and the ugly', () => {
    const { container } = renderColumn()
    container.querySelectorAll('.dp5-pr').forEach((entry) => {
      const labels = Array.from(entry.querySelectorAll('.dp5-gbu dt')).map((dt) => dt.textContent)
      expect(labels).toEqual(['The good', 'The bad', 'The ugly'])
    })
  })

  it('ranks Austin Clout Demons first', () => {
    const { container } = renderColumn()
    expect(container.querySelector('.dp5-pr .dp5-pr-name')).toHaveTextContent('Austin Clout Demons')
  })

  it('has no waiver-wire section', () => {
    renderColumn()
    expect(screen.queryByRole('heading', { name: /on the wire/i })).not.toBeInTheDocument()
  })

  it('does not single out the author team — this is written for the whole league', () => {
    const { container } = renderColumn()
    const entries = Array.from(container.querySelectorAll('.dp5-pr'))
    expect(new Set(entries.map((el) => el.className))).toEqual(new Set(['dp5-pr']))
    const names = Array.from(container.querySelectorAll('.dp5-pr-name'))
    expect(new Set(names.map((el) => el.className))).toEqual(new Set(['dp5-pr-name']))
    expect(container).not.toHaveTextContent(/my team/i)
  })
})
