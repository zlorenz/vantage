/**
 * awardItem — single award/recognition entry for the Awards page.
 *
 * Isolated to page.awardItems (Awards page only, see
 * hideUnlessPageSlug('awards') in page.ts).
 */

import {defineField, defineType} from 'sanity'

export const awardItem = defineType({
  name: 'awardItem',
  title: 'Award Item',
  type: 'object',

  fields: [
    defineField({
      name: 'filmTitle',
      title: 'Film Title',
      type: 'string',
      description: 'The film name as shown on the Awards page.',
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      description: 'The result, e.g. "Winner", "Platinum", "Finalist".',
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: 'titleZh',
      title: 'Title (Chinese)',
      type: 'string',
    }),

    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      description: 'The award or category name.',
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: 'categoryZh',
      title: 'Category (Chinese)',
      type: 'string',
    }),

    defineField({
      name: 'organization',
      title: 'Organization',
      type: 'string',
      description: 'Who gave the award.',
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: 'year',
      title: 'Year',
      type: 'number',
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: 'url',
      title: 'URL',
      type: 'url',
      description: 'Optional link to the award or the organizer.',
    }),

    defineField({
      name: 'credit',
      title: 'Credit',
      type: 'string',
      description:
        'Optional credit line, e.g. "Agency: CNN Create. Production: Vantage Pictures".',
    }),

    defineField({
      name: 'portfolioEntry',
      title: 'Linked Project',
      type: 'reference',
      to: [{type: 'portfolioEntry'}],
      description: 'Optional — link this award to a project.',
    }),
  ],

  preview: {
    select: {
      filmTitle: 'filmTitle',
      title: 'title',
      organization: 'organization',
      year: 'year',
    },
    prepare({filmTitle, title, organization, year}) {
      return {
        title: filmTitle || title,
        subtitle: [title, organization, year].filter(Boolean).join(' — '),
      }
    },
  },
})
