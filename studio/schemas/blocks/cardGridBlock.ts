import { defineArrayMember, defineField, defineType } from 'sanity';
import { ctaField, mediaFields, richTextField, themeField } from './pageBuilderFields';

export default defineType({
  name: 'cardGridBlock',
  title: 'Card Grid',
  type: 'object',
  fields: [
    defineField({ name: 'eyebrow', title: 'Eyebrow', type: 'string', description: 'One short label above this section heading. Leave empty until the copy is approved.' }),
    defineField({ name: 'title', title: 'Title', type: 'string' }),
    defineField({ name: 'subtitle', title: 'Subtitle', type: 'text', rows: 2 }),
    defineField({
      name: 'cards',
      title: 'Cards',
      type: 'array',
      validation: (Rule) => Rule.required().min(1),
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({ name: 'number', title: 'Number', type: 'string' }),
            defineField({ name: 'lead', title: 'Lead', type: 'string' }),
            defineField({ name: 'meta', title: 'Meta', type: 'string' }),
            richTextField(),
            ctaField(),
            defineField({ name: 'icon', title: 'Icon', type: 'image' }),
            ...mediaFields,
          ],
          preview: { select: { title: 'title', media: 'image' } },
        }),
      ],
    }),
    defineField({
      name: 'columns',
      title: 'Columns',
      type: 'number',
      options: {
        list: [
          { title: '2 Columns', value: 2 },
          { title: '3 Columns', value: 3 },
          { title: '4 Columns', value: 4 },
        ],
      },
      initialValue: 3,
    }),
    defineField({
      name: 'variant',
      title: 'Variant',
      description:
        'Event lists one dated card per row. Each card\'s Meta becomes its date block, written as month · day · detail (for example NOV · 6 · 9:30 AM ET).',
      type: 'string',
      options: {
        list: [
          { title: 'Standard', value: 'standard' },
          { title: 'Icon', value: 'icon' },
          { title: 'Numbered', value: 'numbered' },
          { title: 'Credential', value: 'credential' },
          { title: 'Topic', value: 'topic' },
          { title: 'Benefit', value: 'benefit' },
          { title: 'Event', value: 'event' },
        ],
      },
      initialValue: 'standard',
    }),
    defineField({
      name: 'density',
      title: 'Density',
      type: 'string',
      options: {
        list: [
          { title: 'Compact', value: 'compact' },
          { title: 'Standard', value: 'standard' },
        ],
      },
      initialValue: 'standard',
    }),
    defineField({
      name: 'titleWidth',
      title: 'Title Width',
      description: 'Wide lets a long section title run the full content width instead of wrapping at the standard heading measure.',
      type: 'string',
      options: {
        list: [
          { title: 'Default', value: 'default' },
          { title: 'Wide', value: 'wide' },
        ],
      },
      initialValue: 'default',
    }),
    defineField({
      name: 'spacingTop',
      title: 'Top Spacing',
      description:
        'Flush removes this section\'s top padding. Use it when the section above shares the same background, so the gap between them stays at a single section spacing.',
      type: 'string',
      options: {
        list: [
          { title: 'Default', value: 'default' },
          { title: 'Flush', value: 'flush' },
        ],
      },
      initialValue: 'default',
    }),
    themeField('theme', 'Theme', 'light'),
    defineField({
      name: 'pattern',
      title: 'Topography Background',
      description: 'Muted theme only. On by default; turn off for a flat gray section without the artwork.',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: { title: 'title', cards: 'cards' },
    prepare({ title, cards }) {
      return { title: title || 'Card Grid', subtitle: `${cards?.length || 0} cards` };
    },
  },
});
