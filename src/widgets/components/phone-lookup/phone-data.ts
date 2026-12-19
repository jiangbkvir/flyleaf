import phoneDataUrl from './phone.dat?url'
import { LocalizedError } from '@/lib/i18n/errors'
import {
  parsePhoneDatabase,
  type PhoneDatabase,
} from './phone-db'

let databasePromise: Promise<PhoneDatabase> | undefined

type PhoneDatabaseTranslate = Parameters<typeof parsePhoneDatabase>[1]

export function loadPhoneDatabase(
  translate?: PhoneDatabaseTranslate,
): Promise<PhoneDatabase> {
  if (!databasePromise) {
    databasePromise = fetch(phoneDataUrl)
      .then(async (response) => {
        if (!response.ok) {
          throw new LocalizedError(
            translate?.('errors.http', { status: response.status }) ??
              `HTTP ${response.status}`,
          )
        }
        return parsePhoneDatabase(await response.arrayBuffer(), translate)
      })
      .catch((error: unknown) => {
        databasePromise = undefined
        throw error
      })
  }
  return databasePromise
}
