// Original portrait and company artwork, plus the sourced photographs in PHOTO-CREDITS.md.
export const photos = {
  "portrait": {
    "w": 1087,
    "h": 1447,
    "source": "https://spikezhou01.github.io/"
  },
  "interpreting": {
    "w": 1280,
    "h": 960,
    "source": "https://commons.wikimedia.org/wiki/File:Interpreting_booth_Borschette_Conference_Centre_(CCAB),_European_Commission,_Brussels_02.jpg",
    "author": "FrDr",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "steel": {
    "w": 1280,
    "h": 930,
    "source": "https://commons.wikimedia.org/wiki/File:Microstructure_of_a_stainless_steel.jpg",
    "author": "Djhé",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0"
  },
  "innoprom": {
    "w": 1760,
    "h": 990,
    "source": "https://commons.wikimedia.org/wiki/File:%D0%98%D0%9D%D0%9D%D0%9E%D0%9F%D0%A0%D0%9E%D0%9C_2021.jpg",
    "author": "Polina Berestova",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "msu": {
    "w": 1586,
    "h": 900,
    "source": "https://commons.wikimedia.org/wiki/File:2015-MSU.jpg",
    "author": "Ivtorov",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "muctr": {
    "w": 1280,
    "h": 853,
    "source": "https://commons.wikimedia.org/wiki/File:Moscow_Mendeleyev_University_of_Chemical_Technology_of_Russia_Tushino_Building_2022-06-07_1460.jpg",
    "author": "Mike1979 Russia",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "njust": {
    "w": 1760,
    "h": 1320,
    "source": "https://commons.wikimedia.org/wiki/File:The_School_Motto_Gate_in_Nanjing_University_of_Science_and_Technology_2012-05.JPG",
    "author": "猫猫的日记本",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "nanotubes": {
    "w": 1281,
    "h": 885,
    "source": "https://commons.wikimedia.org/wiki/File:Carbon_Nanotube_Measurements_(5887265427).jpg",
    "author": "National Institute of Standards and Technology",
    "license": "Public domain"
  },
  "carbon": {
    "w": 1280,
    "h": 848,
    "source": "https://commons.wikimedia.org/wiki/File:Carbon_fibre_weave.jpg",
    "author": "Christine Twigg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "battery": {
    "w": 1280,
    "h": 720,
    "source": "https://commons.wikimedia.org/wiki/File:Lithium-ion_coin_cell_batteries_in_laboratory_testing_fixture.jpg",
    "author": "Chingo K",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0"
  },
  "fareast": {
    "w": 818,
    "h": 276,
    "brand": "fareast.png",
    "source": "https://spikezhou01.github.io/assets/fareast.png"
  },
  "sanli": {
    "w": 1000,
    "h": 563,
    "brand": "sanli.webp",
    "source": "https://spikezhou01.github.io/assets/sanli.webp"
  },
  "bayun": {
    "w": 602,
    "h": 308,
    "brand": "bayun-logo.png",
    "source": "https://spikezhou01.github.io/assets/bayun-logo.png"
  },
  "hylex": {
    "w": 1000,
    "h": 563,
    "brand": "hylex.webp",
    "source": "https://spikezhou01.github.io/assets/hylex.webp"
  },
  "f1": {
    "w": 1760,
    "h": 739,
    "source": "https://commons.wikimedia.org/wiki/File:FIA_F1_Austria_2022_Nr._55_Sainz_(2)_(edited).jpg",
    "author": "Lukas Raich",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "editor": "Danyele"
  },
  "football": {
    "w": 1280,
    "h": 853,
    "source": "https://commons.wikimedia.org/wiki/File:Adidas_soccer_ball_on_a_grass_pitch_(Unsplash).jpg",
    "author": "Peter Glaser (baraida)",
    "license": "CC0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "skiing": {
    "w": 1000,
    "h": 666,
    "source": "https://commons.wikimedia.org/wiki/File:Freeride_Lech.jpg",
    "author": "Andre Pedak",
    "license": "CC BY-SA 3.0 AT",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/at/"
  },
  "calligraphy": {
    "w": 1760,
    "h": 1173,
    "source": "https://commons.wikimedia.org/wiki/File:%E5%AE%A2%E8%A3%BD%E6%98%A5%E8%81%AF_(62118815).jpeg",
    "author": "Chien Wei 攝影喵",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0"
  }
};
export function photoPath(id,small=false) {
  if(photos[id].brand)return 'assets/partners/'+photos[id].brand;
  return id==='portrait'?'assets/portrait.webp':'assets/photos/'+id+(small?'-small':'')+'.webp';
}
