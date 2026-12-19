import type { ApiErrorCode } from '../../shared/schema/api.ts';

/** Everything that can go wrong: errors of the API and errors found in the browser. */
export type AppErrorCode =
  | ApiErrorCode
  | 'FILE_NOT_PDF'
  | 'FILE_TOO_LARGE'
  | 'FILE_EMPTY'
  | 'FILE_TOO_MANY'
  | 'PDF_PASSWORD'
  | 'PDF_INVALID'
  | 'PDF_NO_TEXT'
  | 'NETWORK'
  | 'RESPONSE_INVALID';

/** Errors of the file itself, so trying again with the same file cannot help. */
export const isFileError = (code: AppErrorCode) => /^(?:FILE|PDF)_/.test(code);

export class AppError extends Error {
  override readonly name = 'AppError';
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.code = code;
  }
}

/** What happened and what to do about it. The only place with error texts for the user. */
export const ERROR_MESSAGES: Record<AppErrorCode, string> = {
  FILE_NOT_PDF: 'To nie jest plik PDF. Wybierz dokument w formacie PDF.',
  FILE_TOO_LARGE: 'Plik ma ponad 10 MB. Wybierz mniejszy albo podziel dokument na części.',
  FILE_EMPTY: 'Ten plik jest pusty. Wybierz inny.',
  FILE_TOO_MANY: 'Wgraj jeden plik. Każdy dokument analizujemy osobno.',
  PDF_PASSWORD: 'Ten PDF jest zabezpieczony hasłem. Zapisz go bez hasła i wgraj ponownie.',
  PDF_INVALID: 'Nie można otworzyć tego PDF-u, prawdopodobnie jest uszkodzony. Wybierz inny plik.',
  PDF_NO_TEXT:
    'Nie znaleźliśmy tekstu w tym PDF-ie. Wgraj wersję z tekstem albo wyraźniejszy skan.',

  NETWORK: 'Nie ma połączenia z serwerem. Sprawdź internet i spróbuj ponownie.',
  RATE_LIMITED: 'Za dużo analiz w krótkim czasie. Spróbuj za minutę.',
  PAYLOAD_TOO_LARGE: 'Dokument jest za duży do analizy.',
  INVALID_REQUEST: 'Nie udało się wysłać dokumentu. Spróbuj ponownie.',
  AI_QUOTA_EXHAUSTED:
    'Darmowy limit analiz się wyczerpał. Odnowi się w ciągu 24 godzin, spróbuj później.',
  AI_BUSY: 'Model jest chwilowo zajęty. Spróbuj ponownie za chwilę.',
  AI_TIMEOUT: 'Analiza trwała za długo. Spróbuj ponownie.',
  AI_INVALID_OUTPUT: 'Nie udało się uzyskać poprawnego wyniku. Spróbuj ponownie.',
  RESPONSE_INVALID: 'Serwer zwrócił niepełny wynik. Spróbuj ponownie.',
  ORIGIN_NOT_ALLOWED: 'Ta strona nie ma dostępu do serwera analizy.',
  NOT_FOUND: 'Serwer analizy jest w innej wersji niż ta strona. Odśwież stronę.',
  INTERNAL: 'Coś poszło nie tak. Spróbuj ponownie.',
};
