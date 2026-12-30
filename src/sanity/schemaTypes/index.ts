import { type SchemaTypeDefinition } from 'sanity'

import {localeString} from './objects/localeString'
import {localeText} from './objects/localeText'
import {localeBlock} from './objects/localeBlock'
import {eventType} from './objects/eventType'
import {processorList} from './objects/processorList'
import {processStep} from './objects/processStep'
import {seo} from './objects/seo'

import {project} from './documents/project'
import {service} from './documents/service'
import {post} from './documents/post'
import {legalPage} from './documents/legalPage'
import {siteSettings} from './documents/siteSettings'
import {teamMember} from './documents/teamMember'

const schemaTypes = [
  // objects
  localeString,
  localeText,
  localeBlock,
  eventType,
  processorList,
  processStep,
  seo,
  // documents
  siteSettings,
  project,
  service,
  post,
  legalPage,
  teamMember,
]

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    ...schemaTypes,
  ],
}
