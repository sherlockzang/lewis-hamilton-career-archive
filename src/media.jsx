import { useLocale } from './locale.jsx';

const photos = {
  cover: {
    file: 'hamilton-cover', small: 'hamilton-cover-small', width: 1320, height: 854, cropped: true,
    description: [
      'Lewis Hamilton in a dark overcoat outside the black door of 10 Downing Street, London, on 4 June 2025',
      '2025 年 6 月 4 日，刘易斯·汉密尔顿身穿深色大衣，站在伦敦唐宁街 10 号的黑色大门前'
    ],
    credit: 'Lauren Hurley / No 10 Downing Street', license: 'OGL v3.0',
    licenseUrl: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
    source: 'https://commons.wikimedia.org/wiki/File:Sir_Lewis_Hamilton_in_front_of_10_Downing_Street.jpg',
    mobile: {
      file: 'hamilton-cover-mobile', small: 'hamilton-cover-mobile-small', wSmall: 640, wLarge: 1080,
      credit: 'Lauren Hurley / No 10',
      source: 'https://commons.wikimedia.org/wiki/File:Sir_Lewis_Hamilton_in_front_of_10_Downing_Street.jpg'
    }
  },
  mclaren: {
    file: 'hamilton-mclaren', small: 'hamilton-mclaren-small', width: 1320, height: 878, cropped: false,
    description: [
      'Rookie Lewis Hamilton (#2) leading McLaren-Mercedes teammate Fernando Alonso (#1) into Turn 1 at the 2007 Canadian Grand Prix on route to his maiden F1 win',
      '2007 年加拿大大奖赛发车一号弯，新秀刘易斯·汉密尔顿（2 号）驾驶迈凯伦-梅赛德斯 MP4-22 领先队友费尔南多·阿隆索（1 号），并在此役斩获个人 F1 首胜'
    ],
    credit: 'Mark McArdle from Canada', license: 'CC BY-SA 2.0', terms: 'by-sa/2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Hamilton_%2B_Alonso_2007_Canada.jpg'
  },
  mercedes: {
    file: 'hamilton-mercedes', small: 'hamilton-mercedes-small', width: 1320, height: 880, cropped: false,
    description: [
      'Lewis Hamilton saluting the Silverstone crowd from the cockpit of his #44 Mercedes-AMG F1 W13 at Luffield after the 2022 British Grand Prix',
      '2022 年英国大奖赛赛后，刘易斯·汉密尔顿驾驶 44 号梅赛德斯-AMG F1 W13 赛车在银石拉菲尔德弯向主场观众挥手致意'
    ],
    credit: 'fuji.tim', license: 'CC BY-SA 2.0', terms: 'by-sa/2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Lewis_Hamilton_salutes_the_Silverstone_crowd_at_Luffield_after_coming_in_third_place_at_the_2022_British_Grand_Prix_(52195615387).jpg'
  },
  ferrari: {
    file: 'hamilton-ferrari', small: 'hamilton-ferrari-small', width: 1320, height: 880, cropped: false,
    description: [
      'Lewis Hamilton driving the #44 Scuderia Ferrari SF-25 across the kerbs at Imola during the 2025 Emilia Romagna Grand Prix',
      '2025 年艾米利亚-罗马涅大奖赛伊莫拉赛道，刘易斯·汉密尔顿驾驶 44 号法拉利 SF-25 赛车压过三色路肩'
    ],
    credit: 'Jen Ross', license: 'CC BY 4.0', terms: 'by/4.0',
    source: 'https://commons.wikimedia.org/wiki/File:FIA_F1_Imola_2025_No._44_Hamilton_(4).jpg'
  },
  podium: {
    file: 'hamilton-podium', small: 'hamilton-podium-small', width: 1320, height: 880, cropped: false,
    description: [
      'Lewis Hamilton raising the winner’s trophy beneath the Union Jack after winning the 2016 United States Grand Prix in Austin',
      '2016 年美国大奖赛奥斯汀站赛后，刘易斯·汉密尔顿在英国国旗映衬下高举分站冠军奖杯'
    ],
    credit: 'pedrik', license: 'CC BY 2.0', terms: 'by/2.0',
    source: 'https://commons.wikimedia.org/wiki/File:Lewis_wins_the_2016_USA_Grand_Prix_(30802946225).jpg'
  }
};

export function ArchivePhoto({ id, hero = false }) {
  const { t } = useLocale();
  const photo = photos[id];
  if (!photo) return null;
  const path = import.meta.env.BASE_URL + 'photos/';
  const src = path + photo.file + '.webp';
  const mob = photo.mobile;
  return <figure className={'archive-photo photo-' + id}>
    <picture>
      {mob && <source media="(max-width: 47.99rem)" sizes="100vw"
        srcSet={`${path}${mob.small}.webp ${mob.wSmall}w, ${path}${mob.file}.webp ${mob.wLarge}w`} />}
      <img src={src} srcSet={photo.small ? `${path}${photo.small}.webp 660w, ${src} ${photo.width}w` : undefined}
        sizes={hero ? '(max-width: 48rem) 100vw, 50vw' : '(max-width: 48rem) 100vw, 52rem'}
        width={photo.width} height={photo.height} alt={t(photo.description)} decoding="async"
        loading={hero ? 'eager' : 'lazy'} fetchPriority={hero ? 'high' : undefined} />
    </picture>
    <figcaption>
      <a className={mob ? 'photo-credit-desktop' : undefined} href={photo.source}>{photo.credit}</a>
      {mob && <a className="photo-credit-mobile" href={mob.source}>{mob.credit || photo.credit}</a>}
      {' · '}
      <a href={photo.licenseUrl ?? 'https://creativecommons.org/licenses/' + photo.terms + '/'}>{photo.license}</a>
      {' · '}
      {photo.cropped ? t('Cropped and resized', '已裁切、缩放') : t('Resized', '已缩放')}
    </figcaption>
  </figure>;
}
