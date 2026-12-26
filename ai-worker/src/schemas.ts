import { z } from 'zod'

// Smart Clustering output schema
export const clusterOutputSchema = z.object({
  clusters: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        color: z
          .enum([
            'yellow',
            'light-green',
            'green',
            'orange',
            'light-blue',
            'blue',
            'light-red',
            'grey',
          ])
          .default('light-green'),
        noteIds: z.array(z.string().min(1)).min(1),
      })
    )
    .min(1),
})

// Text-to-Diagram output schema (real editable shapes + connectors)
export const diagramOutputSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  nodes: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        type: z.enum(['rect', 'ellipse', 'sticky', 'text']).default('rect'),
        label: z.string().trim().min(1).max(120),
        x: z.number().finite().min(-5000).max(5000),
        y: z.number().finite().min(-5000).max(5000),
        w: z.number().finite().min(80).max(480).default(180),
        h: z.number().finite().min(50).max(320).default(90),
        color: z
          .enum([
            'yellow',
            'light-green',
            'green',
            'orange',
            'light-blue',
            'blue',
            'light-red',
            'black',
            'grey',
          ])
          .default('light-blue'),
      })
    )
    .min(1)
    .max(30),
  edges: z
    .array(
      z.object({
        from: z.string().trim().min(1),
        to: z.string().trim().min(1),
        label: z.string().trim().max(80).optional(),
      })
    )
    .max(50)
    .default([]),
})

// Board Summarization output schema
export const summarizeOutputSchema = z.object({
  overview: z.string().trim().min(1).max(800),
  mainTopics: z.array(z.string().trim().min(1)).default([]),
  importantIdeas: z.array(z.string().trim().min(1)).default([]),
  decisions: z.array(z.string().trim().min(1)).default([]),
  actionItems: z.array(z.string().trim().min(1)).default([]),
  risks: z.array(z.string().trim().min(1)).default([]),
  nextSteps: z.array(z.string().trim().min(1)).default([]),
})

export type ClusterOutput = z.infer<typeof clusterOutputSchema>
export type DiagramOutput = z.infer<typeof diagramOutputSchema>
export type SummarizeOutput = z.infer<typeof summarizeOutputSchema>
