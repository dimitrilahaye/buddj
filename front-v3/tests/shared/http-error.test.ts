import { describe, it, expect } from 'vitest';
import {
  errorMessageFromUnknown,
  handleHttpError,
  readHttpErrorMessageFromResponse,
} from '../../src/shared/http-error.js';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('message d’erreur HTTP montré à l’utilisateur', () => {
  it('ne montre pas le message interne d’une erreur serveur', async () => {
    const response = jsonResponse(500, {
      success: false,
      message: 'column MonthDao__account__outflows.is_yearly does not exist',
    });

    const message = await readHttpErrorMessageFromResponse(response);

    expect(message).toBe('Une erreur inattendue est survenue, veuillez réessayer');
  });

  it('montre le message métier d’une erreur de saisie', async () => {
    const response = jsonResponse(422, { success: false, message: 'Le solde initial doit être positif' });

    const message = await readHttpErrorMessageFromResponse(response);

    expect(message).toBe('Le solde initial doit être positif');
  });
});

describe('message montré quand le serveur est injoignable', () => {
  it('remplace le message technique du navigateur', () => {
    expect(() => handleHttpError({ err: new TypeError('Failed to fetch') })).toThrow(
      'Impossible de joindre le serveur'
    );
  });

  it('remplace aussi le message des erreurs réseau sans toast', () => {
    expect(errorMessageFromUnknown(new TypeError('NetworkError when attempting to fetch resource.'))).toBe(
      'Impossible de joindre le serveur'
    );
  });
});
