import { el } from '@/common/utils/dom'
import { DAYS_PER_SEASON, DAYS_PER_WEEK, WEEKS_PER_SEASON } from '@/entrypoints/content/common/utils/constants'
import { querySelectorAll, querySelectorIn } from '@/entrypoints/content/common/utils/dom'
import { PlayerAge, PlayerSkills, Skill } from '@/entrypoints/content/common/utils/player/constants'
import { parsePlayerAge, parsePlayerSkills } from '@/entrypoints/content/common/utils/player/utils'
import {
  HTMS_ABILITY_TABLE,
  HTMS_POINTS_PER_WEEK,
  HTMS_TARGET_AGE_YEARS,
  HTMSPoints,
} from '@/entrypoints/content/modules/player-htms-points/constants'

/**
 * Calculates HTMS points for a player.
 *
 * @see {@link https://www.youtube.com/watch?v=vfVac6S861o}
 * @see {@link https://www87.hattrick.org/Forum/Read.aspx?t=17568840&v=0&a=1&n=43}
 *
 * @param age - The player's age
 * @param skills - The player's skills
 * @returns An object containing:
 *   - `ability`: Current player value based on today's skill levels
 *   - `potential`: Projected value at age 28y0d
 */
export const calcHTMSPoints = (age: PlayerAge, skills: PlayerSkills): HTMSPoints => {
  const ability = Object.entries(skills).reduce(
    (sum, [skill, level]) => sum + HTMS_ABILITY_TABLE[skill as Skill][level],
    0,
  )

  let potential = ability

  if (age.years < HTMS_TARGET_AGE_YEARS) {
    potential += HTMS_POINTS_PER_WEEK[age.years] * ((DAYS_PER_SEASON - age.days) / DAYS_PER_WEEK)

    for (let i = age.years + 1; i < HTMS_TARGET_AGE_YEARS; i++) {
      potential += HTMS_POINTS_PER_WEEK[i] * WEEKS_PER_SEASON
    }
  } else if (age.years in HTMS_POINTS_PER_WEEK) {
    // The published offsets charge a year at the rate of the age it ends at, so the days past this birthday read the
    // next row and the whole years before it start at this one. The table ends at 45, whose last days keep its rate.
    const nextRate = HTMS_POINTS_PER_WEEK[age.years + 1] ?? HTMS_POINTS_PER_WEEK[age.years]
    potential -= nextRate * (age.days / DAYS_PER_WEEK)

    for (let i = age.years; i > HTMS_TARGET_AGE_YEARS; i--) {
      potential -= HTMS_POINTS_PER_WEEK[i] * WEEKS_PER_SEASON
    }
  } else {
    potential -= ability
  }

  potential = Math.round(potential)

  return { ability, potential }
}

const createHTMSRow = (htms: HTMSPoints): HTMLTableRowElement => {
  const labelCell = el('td', { className: 'right', textContent: i18n.t('htms_points_label') })
  const valueCell = el('td', { colSpan: 2 })
  valueCell.append(
    el('span', { title: i18n.t('htms_points_help'), textContent: `${htms.ability} / ${htms.potential}` }),
  )

  const row = el('tr')
  row.append(labelCell, valueCell)

  return row
}

export const processPlayer = (playerElement: Element, ageElement: Element): void => {
  const playerSkillsElement = querySelectorIn(playerElement, '.transferPlayerSkills', false)
  if (!playerSkillsElement) return

  const age = parsePlayerAge(ageElement)
  const skills = parsePlayerSkills(playerSkillsElement)
  if (!age || !skills) return

  const htms = calcHTMSPoints(age, skills)
  const tbody = querySelectorIn(playerElement, '.transferPlayerInformation table tbody')
  if (!tbody) return

  tbody.appendChild(createHTMSRow(htms))
}

export const processPlayers = (playerSelector: string, ageSelector: string): void => {
  querySelectorAll(playerSelector).forEach((playerElement) => {
    const ageElement = querySelectorIn(playerElement, ageSelector)
    if (ageElement) processPlayer(playerElement, ageElement)
  })
}
