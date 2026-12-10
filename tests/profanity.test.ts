import { describe, expect, test } from 'bun:test';
import { censorText } from '../src/server/profanity';

describe('profanity filter (TR + EN)', () => {
  test('censors Turkish swears, abbreviations, inflections, phrases, and punctuation safely', () => {
    expect(censorText('selam amk!')).toBe('selam ***!');
    expect(censorText('oç')).toBe('***');
    expect(censorText('ebenin amı')).toBe('****** ***');
    expect(censorText('ebenin ami!')).toBe('****** ***!');
    expect(censorText('ananın amı')).toBe('****** ***');
    expect(censorText('orospu çocuğu')).toBe('****** ******');
    expect(censorText('amına koyayım')).toBe('***** ******');
    expect(censorText('sik siki sikiş')).toBe('*** **** *****');
    expect(censorText('götünü yiyim')).toBe('****** yiyim');
    expect(censorText('siktir git')).toBe('****** git');
    expect(censorText('orospuluk yapma')).toBe('****** yapma');
    expect(censorText('piçlik etme')).toBe('****** etme');
    expect(censorText('bu ne boktan iş')).toBe('bu ne ****** iş');
  });

  test('censors English swears from dictionary and custom list', () => {
    expect(censorText('what the fuck?')).toBe('what the ****?');
    expect(censorText('total bullshit!')).toBe('total ******!');
    expect(censorText('shut up bitch')).toBe('shut up *****');
  });

  test('catches leetspeak, repeated letters, dotted, and spaced-out bypasses', () => {
    expect(censorText('@mk')).toBe('***');
    expect(censorText('$1kt1r')).toBe('******');
    expect(censorText('siiiiktiiiir')).toBe('******');
    expect(censorText('o.ç.')).toBe('***.');
    expect(censorText('a m k')).toBe('* * *');
    expect(censorText('f u c k')).toBe('* * * *');
  });

  test('preserves harmless Turkish and English words (Scunthorpe check)', () => {
    const safeSentences = [
      'sıkıntı yok arkadaşlar!',
      'sık sık görüşelim, sıkı tutun, amin!',
      'leblebiyi masaya götürdüm',
      'Şeytan Güldüren harika olmuş',
      'ama amcam tamam dedi, samimi bir kampüs partisi',
      'neon cocktail and classic bass class',
      'hello glass button party',
    ];
    for (const s of safeSentences) {
      expect(censorText(s)).toBe(s);
    }
  });
});
