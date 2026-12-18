# PDF Insight

Wgrywasz PDF i dostajesz streszczenie, kluczowe dane i plik JSON.

**Demo:** https://konradakai.github.io/pdf-insight/

- Streszczenie i najważniejsze punkty w języku dokumentu, polskim, angielskim i innych.
- Osoby, organizacje, kwoty i daty w uporządkowanej formie, do pobrania jako JSON o stałym schemacie.
- Każda kwota i data jest sprawdzana w tekście dokumentu. Czego tam nie ma, tego nie ma w wyniku.
- Odczyt skanów, długie dokumenty i historia ostatnich wyników w przeglądarce.

## Jak to działa

```mermaid
sequenceDiagram
  participant P as Przeglądarka
  participant W as Worker (API)
  participant M as Workers AI
  P->>P: sprawdza plik, pdf.js czyta tekst stron
  opt strona bez tekstu (skan)
    P->>W: POST /api/ocr, obraz strony
    W->>M: przepisz tekst
    M-->>P: tekst strony
  end
  P->>W: POST /api/analyze, tekst stron
  W->>W: origin, limit żądań, rozmiar, schemat
  W->>W: czyści tekst, wycina instrukcje dla AI
  par opis całego dokumentu
    W->>M: streszczenie, punkty, osoby, firmy
  and kwoty i daty, osobno z każdej części tekstu
    W->>M: kwoty, daty, podejrzane polecenia
  end
  M-->>W: odpowiedzi JSON
  W->>W: walidacja, łączenie, weryfikacja kwot i dat
  W-->>P: wynik i ostrzeżenia
  P->>P: ponowna walidacja, widok, historia
```

Model opisuje treść, a kod odpowiada za resztę: nazwę pliku, liczbę stron, ostrzeżenia, metadane i weryfikację wartości.

## Architektura i decyzje

| Decyzja                                 | Alternatywa                            | Powód                                                                                                        |
| --------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Cloudflare Workers AI przez binding     | API z kluczem (OpenAI, Claude, Gemini) | Darmowy dzienny limit, a w projekcie nie ma klucza, który mógłby wyciec.                                     |
| PDF czytany w przeglądarce przez pdf.js | Odczyt na serwerze                     | Plik nie opuszcza komputera użytkownika. Darmowy Worker ma 10 ms czasu procesora na żądanie, za mało na PDF. |
| Jeden schemat Zod w `shared/`           | Osobne typy frontu i API               | Z tego samego schematu powstają typy, walidacja odpowiedzi modelu, API i historii.                           |
| Weryfikacja kwot i dat w kodzie         | Zaufanie do modelu                     | Model może wymyślić liczbę. Kod szuka jej w dokumencie i usuwa, gdy jej nie znajdzie.                        |
| Instrukcje dla AI wycinane z tekstu     | Sama prośba w prompcie                 | Model nie może posłuchać polecenia, którego nie widzi.                                                       |
| Kilka krótkich pytań naraz              | Jedno długie pytanie                   | Czas zależy od długości odpowiedzi. Opis powstaje z całości, kwoty i daty z części tekstu, a łączy je kod.   |
| Bez bazy danych i pamięci podręcznej    | Zapis wyników na serwerze              | To cudze dokumenty. Historia jest tylko w przeglądarce użytkownika.                                          |
| React bez routera i bibliotek stanu     | Next.js, Redux                         | Jedna strona i pięć stanów opisanych jednym reducerem.                                                       |

## Bezpieczeństwo i prywatność

| Ryzyko                                | Ochrona                                                                                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wyciek klucza API                     | Klucza nie ma. gitleaks sprawdza każdy commit i całą historię w CI.                                                                                                               |
| Polecenia dla AI ukryte w dokumencie  | Znane wzorce są wycinane przed wywołaniem modelu. Dokument jest między losowymi znacznikami jako dane. Model zgłasza podejrzane zdania, a użytkownik widzi ostrzeżenie z cytatem. |
| Zmyślone lub podstawione kwoty i daty | Weryfikacja w tekście dokumentu, bez wyciętych poleceń.                                                                                                                           |
| Nadużycie API                         | Lista dozwolonych adresów (CORS), limit żądań na adres IP, limity rozmiaru liczone w trakcie odczytu, twardy dzienny limit darmowego planu.                                       |
| Złośliwa treść na stronie             | React escapuje tekst, ESLint zakazuje `dangerouslySetInnerHTML`, a CSP blokuje obce skrypty i połączenia.                                                                         |
| Ujawnienie treści dokumentu           | Nie zapisujemy jej i nie logujemy. Logi zawierają tylko kod błędu i czas.                                                                                                         |

Do Cloudflare Workers AI trafia tekst dokumentu, a ze stron bez tekstu ich obraz. Plik PDF zostaje w przeglądarce.

## Wynik

```json
{
  "document": {
    "fileName": "umowa.pdf",
    "pages": 3,
    "language": "pl",
    "type": "umowa",
    "title": "Umowa najmu lokalu biurowego nr 7/2026",
    "date": "2026-05-04"
  },
  "summary": "Umowa dotyczy najmu lokalu biurowego w Krakowie. Czynsz wynosi 4 500,00 zł netto miesięcznie. Najem trwa do 31 maja 2028 r.",
  "keyPoints": [
    "Czynsz 4 500,00 zł netto miesięcznie",
    "Kaucja 9 000,00 zł",
    "Najem na 24 miesiące"
  ],
  "entities": {
    "organizations": ["Alfa Nieruchomości sp. z o.o.", "Beta Studio S.A."],
    "people": ["Jan Testowy"]
  },
  "amounts": [
    { "value": 4500, "currency": "PLN", "context": "czynsz miesięczny netto" },
    { "value": 9000, "currency": "PLN", "context": "kaucja" }
  ],
  "dates": [{ "date": "2026-06-01", "context": "początek najmu" }],
  "keywords": ["najem", "lokal biurowy", "czynsz", "kaucja", "wypowiedzenie"],
  "warnings": [
    {
      "code": "OCR_USED",
      "message": "Strona 3 to skan. Odczytaliśmy ją automatycznie, więc porównaj dane z oryginałem.",
      "pages": [3]
    }
  ],
  "meta": {
    "schemaVersion": "1.0",
    "model": "@cf/google/gemma-4-26b-a4b-it",
    "analyzedAt": "2026-12-18T20:00:00.000Z",
    "durationMs": 8200,
    "chunks": 1,
    "ocrPages": [3],
    "truncated": false,
    "usage": { "calls": 2, "inputTokens": 3400, "outputTokens": 620, "neurons": 47.8 }
  }
}
```

Pełny schemat jest w [`shared/schema/result.ts`](shared/schema/result.ts). Dwa pola są dodatkiem:

- `warnings` mówi, czego wynik nie obejmuje: strony bez tekstu, odczytane skany, wycięte polecenia, usunięte wartości, ucięty tekst;
- `meta` zawiera model, czas, liczbę części tekstu i koszt w neuronach (jednostkach Workers AI).

## Uruchomienie lokalne

Wymagania: Node.js 24.

```bash
npm ci
cp .env.example .env
cp .dev.vars.example .dev.vars
```

Z przykładowymi odpowiedziami, bez konta Cloudflare i bez kosztów:

```bash
npm run dev:api:mock
npm run dev
```

Z prawdziwym modelem potrzebne jest własne, darmowe konto Cloudflare (`npx wrangler login`) z ustawioną subdomeną workers.dev. Zamiast pierwszej komendy uruchom `npm run dev:api`. Wywołania zużywają dzienny limit tego konta.

Strona działa pod adresem http://localhost:5173/pdf-insight/.

| Zmienna                | Gdzie                             | Znaczenie                                    |
| ---------------------- | --------------------------------- | -------------------------------------------- |
| `VITE_API_URL`         | `.env`, w CI zmienna repozytorium | Adres Workera                                |
| `ALLOWED_ORIGINS`      | `wrangler.jsonc`, `.dev.vars`     | Strony, które mogą używać API                |
| `AI_MODE`              | `wrangler.jsonc`, `.dev.vars`     | `live` albo `mock`                           |
| `AI_MODEL`             | `wrangler.jsonc`                  | Model używany do analizy                     |
| `ALLOW_MODEL_OVERRIDE` | tylko `.dev.vars`                 | Pozwala skryptowi porównującemu wybrać model |

## Testy i jakość

```bash
npm test             # Vitest: schematy, liczby i daty, weryfikacja, Worker na atrapie modelu
npm run lint         # ESLint z typami i regułami dostępności
npm run typecheck
npm run eval -- wynik.json oczekiwania.json
```

Skrypt `eval` ocenia pobrany JSON względem listy faktów przygotowanej wcześniej dla tego dokumentu. `npm run bench` wysyła ten sam dokument do kilku modeli i porównuje czas, koszt i wynik oceny.

## Wdrożenie

- **Strona:** GitHub Actions przy każdym pushu do `main` sprawdza kod, buduje stronę i publikuje ją na GitHub Pages.
- **API:** `npm run deploy:api`. W GitHubie nie ma żadnego tokenu Cloudflare. Stopka strony pokazuje wersję strony i API, więc widać, czy do siebie pasują.

## Znane ograniczenia

- Darmowy plan daje 10 tys. neuronów dziennie, wspólnych dla wszystkich użytkowników demo. Po wyczerpaniu aplikacja mówi, kiedy limit wróci.
- Analizujemy do 105 tys. znaków tekstu i do 3 stron skanów. Resztę pomijamy i mówimy o tym w ostrzeżeniu.
- Odczyt skanu może mieć błędy. Skany zapisane w formatach JPEG 2000 i JBIG2 nie są odczytywane.
- Weryfikacja potwierdza, że kwota lub data jest w dokumencie, ale nie sprawdza jej opisu.
- CORS nie jest uwierzytelnieniem, bo program inny niż przeglądarka może go ominąć. Limit żądań Cloudflare liczy osobno w każdej lokalizacji.
- Lista wzorców poleceń dla AI nie będzie nigdy pełna, dlatego jest jedną z kilku warstw.

## Struktura repo

```
src/       strona: React, odczyt PDF-u, historia
worker/    API: kontrola żądań, prompty, wywołania modelu
shared/    wspólne: schematy Zod, limity, liczby i daty, weryfikacja
scripts/   porównanie modeli i ocena jakości
```

Przebieg prac z AI, kluczowe prompty i pomyłki opisuje [AI_LOG.md](AI_LOG.md).
