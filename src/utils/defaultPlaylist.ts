import { PlaylistItem } from "../types";

export const DEFAULT_PLAYLIST_VERSION = "88_v1";
export const DEFAULT_PLAYLIST_VERSION_KEY = "fb_web_music_version";
export const DEFAULT_PLAYLIST_ADMIN_EDITED_KEY = "fb_web_music_admin_edited";

/**
 * HARDCODED INITIAL PLAYLIST (88 SONGS)
 * Never delete, truncate, or replace this canonical 88-song list.
 */
export const DEFAULT_WEB_MUSIC: PlaylistItem[] = [
  {
    id: "default_song_01",
    title: "Một Người Nhẹ Nhàng Hơn",
    artist: "Tiên & Trang",
    url: "https://open.spotify.com/search/M%E1%BB%99t%20Ng%C6%B0%E1%BB%9Di%20Nh%E1%BA%B9%20Nh%C3%A0ng%20H%C6%A1n%20Ti%C3%AAn%20%26%20Trang",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d3/7d/87/d37d8790-5092-f4d9-ee1e-d99c569ac88d/mzaf_984878396922046419.plus.aac.p.m4a",
  },
  {
    id: "default_song_02",
    title: "Dự Báo Thời Tiết Hôm Nay Mưa",
    artist: "GREY D",
    url: "https://open.spotify.com/search/D%E1%BB%B1%20B%C3%A1o%20Th%E1%BB%9Di%20Ti%E1%BA%BFt%20H%C3%B4m%20Nay%20M%C6%B0a%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ab/bf/83/abbf83ca-1253-e347-5637-faa16c817d9d/mzaf_11397194726122149172.plus.aac.p.m4a",
  },
  {
    id: "default_song_03",
    title: "Thường",
    artist: "Thịnh Suy",
    url: "https://open.spotify.com/search/Th%C6%B0%E1%BB%9Dng%20Th%E1%BB%8Bnh%20Suy",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/3b/4a/69/3b4a6915-9d60-1997-363c-057963c868d4/mzaf_5269037336630017288.plus.aac.p.m4a",
  },
  {
    id: "default_song_04",
    title: "Úm Ba La",
    artist: "Uprize",
    url: "https://open.spotify.com/search/%C3%9Am%20Ba%20La%20Uprize",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/79/d7/38/79d7386e-d7ad-965d-96be-f1ef4b692de3/mzaf_6159903669680549668.plus.aac.p.m4a",
  },
  {
    id: "default_song_05",
    title: "Như Một Người Dưng",
    artist: "OSAD & Hà An Huy",
    url: "https://open.spotify.com/search/Nh%C6%B0%20M%E1%BB%99t%20Ng%C6%B0%E1%BB%9Di%20D%C6%B0ng%20OSAD%20%26%20H%C3%A0%20An%20Huy",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/82/bf/ba/82bfba1d-2f69-067a-2d42-5136a39abfa4/mzaf_13884257976507113729.plus.aac.p.m4a",
  },
  {
    id: "default_song_06",
    title: "Cơn Đau",
    artist: "Wren Evans",
    url: "https://open.spotify.com/search/C%C6%A1n%20%C4%90au%20Wren%20Evans",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview122/v4/1e/f7/28/1ef728e6-c938-39c3-02f9-3b48f10d2a2d/mzaf_15462022888761251453.plus.aac.p.m4a",
  },
  {
    id: "default_song_07",
    title: "Shhhhhhh",
    artist: "WEAN & tlinh",
    url: "https://open.spotify.com/search/Shhhhhhh%20WEAN%20%26%20tlinh",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/18/76/c7/1876c798-78e1-0b88-1edf-fe1d4eb3fc8b/mzaf_12561464740053648232.plus.aac.p.m4a",
  },
  {
    id: "default_song_08",
    title: "Dạo Gần Đây Anh Thấy Anh Không Bằng Ai Hết",
    artist: "HIEUTHUHAI",
    url: "https://open.spotify.com/search/D%E1%BA%A1o%20G%E1%BA%A7n%20%C4%90%C3%A2y%20Anh%20Th%E1%BA%A5y%20Anh%20Kh%C3%B4ng%20B%E1%BA%B1ng%20Ai%20H%E1%BA%BFt%20HIEUTHUHAI",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/40/7c/85/407c8510-114d-421c-dd4a-c34f7934e99a/mzaf_16702009321589419112.plus.aac.p.m4a",
  },
  {
    id: "default_song_09",
    title: "Có Đôi Điều",
    artist: "Shiki",
    url: "https://open.spotify.com/search/C%C3%B3%20%C4%90%C3%B4i%20%C4%90i%E1%BB%81u%20Shiki",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ba/f9/37/baf937bb-3cc7-2869-8812-32bd91f7079f/mzaf_7486025278440760618.plus.aac.p.m4a",
  },
  {
    id: "default_song_10",
    title: "Perfect",
    artist: "Shiki",
    url: "https://open.spotify.com/search/Perf%E1%BB%81ct%20Shiki",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7b/0a/c7/7b0ac75b-5f85-9a65-1240-637a1d974e90/mzaf_13883872102089015034.plus.aac.p.m4a",
  },
  {
    id: "default_song_11",
    title: "Nằm Bên Anh",
    artist: "Minh Đinh & Hà An Huy",
    url: "https://open.spotify.com/search/N%E1%BA%B1m%20B%C3%AAn%20Anh%20Minh%20%C4%90inh%20%26%20H%C3%A0%20An%20Huy",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e0/b8/36/e0b836ac-ff6e-0e34-6404-2e584041c78e/mzaf_13988267761073457925.plus.aac.p.m4a",
  },
  {
    id: "default_song_12",
    title: "Peppa’s Summer",
    artist: "Ân Ngờ",
    url: "https://open.spotify.com/search/Peppa%E2%80%99s%20Summer%20%C3%82n%20Ng%E1%BB%9D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/42/19/bf/4219bff3-e0d5-af33-fbef-575379e661e6/mzaf_9890088352429640022.plus.aac.p.m4a",
  },
  {
    id: "default_song_13",
    title: "Hà Nội",
    artist: "Obito & VSTRA",
    url: "https://open.spotify.com/search/H%C3%A0%20N%E1%BB%99i%20Obito%20%26%20VSTRA",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b5/36/74/b536742c-cc7a-9601-5a5b-afaa81f3ab0c/mzaf_5919044548784219380.plus.aac.p.m4a",
  },
  {
    id: "default_song_14",
    title: "Tết Tình",
    artist: "Anh Trai Say Hi 2",
    url: "https://open.spotify.com/search/T%E1%BA%BFt%20T%C3%ACnh%20Anh%20Trai%20Say%20Hi%202",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b0/13/7c/b0137c01-aa71-4764-11a0-8930dbd3afe1/mzaf_9928953135043326013.plus.aac.p.m4a",
  },
  {
    id: "default_song_15",
    title: "Công Tử Văn Thơ",
    artist: "MONO",
    url: "https://open.spotify.com/search/C%C3%B4ng%20T%E1%BB%AD%20V%C4%83n%20Th%C6%A1%20MONO",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/64/e5/e2/64e5e29b-8ad7-1f84-a810-7110827c94e6/mzaf_17510350312793776671.plus.aac.p.m4a",
  },
  {
    id: "default_song_16",
    title: "Yêu Em Như",
    artist: "GREY D",
    url: "https://open.spotify.com/search/Y%C3%AAu%20Em%20Nh%C6%B0%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/36/a2/93/36a29319-fa33-9802-d54e-cf03f5e091db/mzaf_14301732290898991504.plus.aac.p.m4a",
  },
  {
    id: "default_song_17",
    title: "Mộng Tình",
    artist: "GREY D",
    url: "https://open.spotify.com/search/M%E1%BB%99ng%20T%C3%ACnh%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/80/9e/98/809e98bb-e874-7f8d-37a5-e7c40af4e638/mzaf_3467175256016314664.plus.aac.p.m4a",
  },
  {
    id: "default_song_18",
    title: "Nhẹ Buông",
    artist: "Hằng Ssi",
    url: "https://open.spotify.com/search/Nh%E1%BA%B9%20Bu%C3%B4ng%20H%E1%BA%B1ng%20Ssi",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/50/e4/ba/50e4ba5b-60aa-0928-b1be-d0f162770d88/mzaf_3871832867149612799.plus.aac.p.m4a",
  },
  {
    id: "default_song_19",
    title: "First Dance (Mải Mê)",
    artist: "Uprize",
    url: "https://open.spotify.com/search/First%20Dance%20(M%E1%BA%A3i%20M%C3%AA)%20Uprize",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0c/15/d4/0c15d43a-e04a-8ba0-e406-51f55f8572ec/mzaf_10892706438678577501.plus.aac.p.m4a",
  },
  {
    id: "default_song_20",
    title: "Đường Về",
    artist: "GREY D",
    url: "https://open.spotify.com/search/%C4%90%C6%B0%E1%BB%9Dng%20V%E1%BB%81%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ff/ca/3d/ffca3d85-4b84-0bc3-85c2-b28720db7965/mzaf_8209901049913537318.plus.aac.p.m4a",
  },
  {
    id: "default_song_21",
    title: "Bức Tranh Và Cánh Chim",
    artist: "Hoàng Dũng",
    url: "https://open.spotify.com/search/B%E1%BB%A9c%20Tranh%20V%C3%A0%20C%C3%A1nh%20Chim%20Ho%C3%A0ng%20D%C5%A9ng",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/a8/d5/c6/a8d5c6c2-7378-8edb-7ac2-705fba542e60/mzaf_16113303691626178610.plus.aac.p.m4a",
  },
  {
    id: "default_song_22",
    title: "Cuối Tuần",
    artist: "Hoàng Dũng",
    url: "https://open.spotify.com/search/Cu%E1%BB%91i%20Tu%E1%BA%A7n%20Ho%C3%A0ng%20D%C5%A9ng",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/17/28/c2/1728c2a4-0d60-f865-b2f1-81cb0c3ccca4/mzaf_15074753489586057917.plus.aac.p.m4a",
  },
  {
    id: "default_song_23",
    title: "Tìm Thấy Nhau",
    artist: "Sivan",
    url: "https://open.spotify.com/search/T%C3%ACm%20Th%E1%BA%A5y%20Nhau%20Sivan",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/25/1d/76/251d7601-03fd-8b0c-4765-fc7b1504abf8/mzaf_749920555758000816.plus.aac.p.m4a",
  },
  {
    id: "default_song_24",
    title: "Hoá Ra",
    artist: "GREY D",
    url: "https://open.spotify.com/search/Ho%C3%A1%20Ra%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/19/d9/7a/19d97a59-fa03-3970-ea68-d7ce419c258f/mzaf_7699642681287628629.plus.aac.p.m4a",
  },
  {
    id: "default_song_25",
    title: "Tựa Đầu",
    artist: "GREY D",
    url: "https://open.spotify.com/search/T%E1%BB%B1a%20%C4%90%E1%BA%A7u%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f2/a7/91/f2a79115-2c57-ece7-4371-c2275ec19321/mzaf_4286733902951972635.plus.aac.p.m4a",
  },
  {
    id: "default_song_26",
    title: "1001 Câu Trả Lời",
    artist: "GREY D",
    url: "https://open.spotify.com/search/1001%20C%C3%A2u%20Tr%E1%BA%A3%20L%E1%BB%9Di%20GREY%20D",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c6/48/0d/c6480d6b-5b1d-ff01-40e6-b2b8144fbf4a/mzaf_12523206449269606598.plus.aac.p.m4a",
  },
  {
    id: "default_song_27",
    title: "Biết Đâu",
    artist: "Maydays",
    url: "https://open.spotify.com/search/Bi%E1%BA%BFt%20%C4%90%C3%A2u%20Maydays",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b0/03/f0/b003f0c5-56a8-1a7b-95a0-923d6fa0d191/mzaf_18331275456556351545.plus.aac.p.m4a",
  },
  {
    id: "default_song_28",
    title: "Phép Màu",
    artist: "Maydays",
    url: "https://open.spotify.com/search/Ph%C3%A9p%20M%C3%A0u%20Maydays",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0b/33/df/0b33dfe2-9239-965e-66e8-11f74fab3bda/mzaf_14905600269249517060.plus.aac.p.m4a",
  },
  {
    id: "default_song_29",
    title: "Cây Thông Cô Đơn",
    artist: "NEGAV",
    url: "https://open.spotify.com/search/C%C3%A2y%20Th%C3%B4ng%20C%C3%B4%20%C4%90%C6%A1n%20NEGAV",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview122/v4/8d/f9/6f/8df96feb-165d-fdd2-c2ba-d65394345ac3/mzaf_16716788418159481233.plus.aac.p.m4a",
  },
  {
    id: "default_song_30",
    title: "Chưa Phải Là Yêu",
    artist: "HURRYKNG",
    url: "https://open.spotify.com/search/Ch%C6%B0a%20Ph%E1%BA%A3i%20L%C3%A0%20Y%C3%AAu%20HURRYKNG",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/69/a7/f2/69a7f232-fb2a-e60f-b7db-8bc392f18af5/mzaf_2187630108352735304.plus.aac.p.m4a",
  },
  {
    id: "default_song_31",
    title: "Xoay Vòng",
    artist: "Tinh Hà Say Hi",
    url: "https://open.spotify.com/search/Xoay%20V%C3%B2ng%20Tinh%20H%C3%A0%20Say%20Hi",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8f/5a/03/8f5a0370-7494-8f90-93f5-6c8bc03601e9/mzaf_740776285129828517.plus.aac.p.m4a",
  },
  {
    id: "default_song_32",
    title: "No Alcohol",
    artist: "NEGAV & HURRYKNG",
    url: "https://open.spotify.com/search/No%20Alcohol%20NEGAV%20%26%20HURRYKNG",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b0/53/ad/b053adc4-936e-3bec-799d-182855bcc75b/mzaf_16794697654692774839.plus.aac.p.m4a",
  },
  {
    id: "default_song_33",
    title: "Tìm Thấy Nhau",
    artist: "Sivan",
    url: "https://open.spotify.com/search/T%C3%ACm%20Th%E1%BA%A5y%20Nhau%20Sivan",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/25/1d/76/251d7601-03fd-8b0c-4765-fc7b1504abf8/mzaf_749920555758000816.plus.aac.p.m4a",
  },
  {
    id: "default_song_34",
    title: "Để Dành Khi Thức Giấc",
    artist: "Sivan",
    url: "https://open.spotify.com/search/%C4%90%E1%BB%83%20D%C3%A0nh%20Khi%20Th%E1%BB%A9c%20Gi%E1%BA%A5c%20Sivan",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/55/de/cc/55decc10-0dad-0b6a-ab29-0ddfc04f055d/mzaf_11543068062887287832.plus.aac.p.m4a",
  },
  {
    id: "default_song_35",
    title: "Hôm Nay Trời Nắng",
    artist: "Kis",
    url: "https://open.spotify.com/search/H%C3%B4m%20Nay%20Tr%E1%BB%9Di%20N%E1%BA%AFng%20Kis",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cf/5c/2b/cf5c2b77-a6e8-3de5-199d-7605a999f492/mzaf_8492824528343324545.plus.aac.p.m4a",
  },
  {
    id: "default_song_36",
    title: "About You",
    artist: "The 1975",
    url: "https://open.spotify.com/search/About%20You%20The%201975",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d0/8c/64/d08c6440-e727-10ab-589c-e36d5afea47e/mzaf_15879604028025493401.plus.aac.p.m4a",
  },
  {
    id: "default_song_37",
    title: "Falling Behind",
    artist: "Laufey",
    url: "https://open.spotify.com/search/Falling%20Behind%20Laufey",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/7b/55/23/7b552370-3e2f-7c0a-d701-29a668e4f08c/mzaf_1682090253690578844.plus.aac.p.m4a",
  },
  {
    id: "default_song_38",
    title: "Magnolia",
    artist: "Laufey",
    url: "https://open.spotify.com/search/Magnolia%20Laufey",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/2d/08/11/2d081185-e66c-6b09-2b60-07e4a19bbd7c/mzaf_13702945879819477802.plus.aac.p.m4a",
  },
  {
    id: "default_song_39",
    title: "Robbers",
    artist: "The 1975",
    url: "https://open.spotify.com/search/Robbers%20The%201975",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e7/36/91/e73691fa-301b-5aed-bf48-dfdc2d10a598/mzaf_10585136800088134084.plus.aac.p.m4a",
  },
  {
    id: "default_song_40",
    title: "Daylight",
    artist: "Taylor Swift",
    url: "https://open.spotify.com/search/Daylight%20Taylor%20Swift",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0d/33/90/0d339028-f41d-5d8d-4ed3-64a7937524ac/mzaf_9843072127245390587.plus.aac.p.m4a",
  },
  {
    id: "default_song_41",
    title: "Earrings",
    artist: "Malcolm Todd",
    url: "https://open.spotify.com/search/Earrings%20Malcolm%20Todd",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d4/97/06/d4970622-b87b-9af3-b375-21af92396852/mzaf_1443470814230920096.plus.aac.p.m4a",
  },
  {
    id: "default_song_42",
    title: "Roommates",
    artist: "Malcolm Todd",
    url: "https://open.spotify.com/search/Roommates%20Malcolm%20Todd",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b2/e4/53/b2e45397-6552-2d33-99c8-f32c8171117e/mzaf_4737854752524974918.plus.aac.p.m4a",
  },
  {
    id: "default_song_43",
    title: "I Wanna Be Yours",
    artist: "Arctic Monkeys",
    url: "https://open.spotify.com/search/I%20Wanna%20Be%20Yours%20Arctic%20Monkeys",
    previewUrl: null,
  },
  {
    id: "default_song_44",
    title: "Mystery of Love",
    artist: "Sufjan Stevens",
    url: "https://open.spotify.com/search/Mystery%20of%20Love%20Sufjan%20Stevens",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/06/9f/92/069f92f8-b070-cfda-f486-d1ef3c14a57e/mzaf_16198863306443652411.plus.aac.p.m4a",
  },
  {
    id: "default_song_45",
    title: "Lovers Rock",
    artist: "TV Girl",
    url: "https://open.spotify.com/search/Lovers%20Rock%20TV%20Girl",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/42/a1/c3/42a1c316-f002-3b36-7b5f-855fc3bcce7d/mzaf_14970673755229581510.plus.aac.p.m4a",
  },
  {
    id: "default_song_46",
    title: "Best Part",
    artist: "Daniel Caesar",
    url: "https://open.spotify.com/search/Best%20Part%20Daniel%20Caesar",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/57/5a/30/575a30e2-83b2-0810-104d-681343521476/mzaf_10862779365075492896.plus.aac.p.m4a",
  },
  {
    id: "default_song_47",
    title: "End of Beginning",
    artist: "Djo",
    url: "https://open.spotify.com/search/End%20of%20Beginning%20Djo",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/97/ef/c7/97efc79f-42a3-4d06-caa3-00e63080c855/mzaf_18297237585309783952.plus.aac.p.m4a",
  },
  {
    id: "default_song_48",
    title: "Those Eyes",
    artist: "New West",
    url: "https://open.spotify.com/search/Those%20Eyes%20New%20West",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0c/03/e7/0c03e7e5-f323-7af0-4892-2cee9127a526/mzaf_17593105715071408970.plus.aac.p.m4a",
  },
  {
    id: "default_song_49",
    title: "No. 1 Party Anthem",
    artist: "Arctic Monkeys",
    url: "https://open.spotify.com/search/No.%201%20Party%20Anthem%20Arctic%20Monkeys",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ea/32/b4/ea32b4ce-8211-8e63-024e-cf18c42e2eda/mzaf_15252909301723072031.plus.aac.p.m4a",
  },
  {
    id: "default_song_50",
    title: "Love Me Like You Do",
    artist: "Ellie Goulding",
    url: "https://open.spotify.com/search/Love%20Me%20Like%20You%20Do%20Ellie%20Goulding",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/13/2a/d1/132ad1a8-f17b-691c-fa2d-0412418e6d23/mzaf_6651959608559827173.plus.aac.p.m4a",
  },
  {
    id: "default_song_51",
    title: "Understand",
    artist: "keshi",
    url: "https://open.spotify.com/search/Understand%20keshi",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/17/c8/0b/17c80b1b-756d-141d-07ad-312a2abfd1f5/mzaf_3423709056660709534.plus.aac.p.m4a",
  },
  {
    id: "default_song_52",
    title: "Limbo",
    artist: "keshi",
    url: "https://open.spotify.com/search/Limbo%20keshi",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/17/af/4f/17af4f54-993d-b209-8bc7-46ea888f1280/mzaf_1848130934536833127.plus.aac.p.m4a",
  },
  {
    id: "default_song_53",
    title: "WANTCHU",
    artist: "keshi",
    url: "https://open.spotify.com/search/WANTCHU%20keshi",
    previewUrl: null,
  },
  {
    id: "default_song_54",
    title: "Always",
    artist: "Daniel Caesar",
    url: "https://open.spotify.com/search/Always%20Daniel%20Caesar",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/29/94/e4/2994e49b-8613-f5bb-8533-7cf13de92630/mzaf_12958362463531140094.plus.aac.p.m4a",
  },
  {
    id: "default_song_55",
    title: "Ride",
    artist: "HYBS",
    url: "https://open.spotify.com/search/Ride%20HYBS",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/82/0b/03/820b0322-151f-8bf6-b5f4-589200df6750/mzaf_6523044115727693038.plus.aac.p.m4a",
  },
  {
    id: "default_song_56",
    title: "Tip Toe",
    artist: "HYBS",
    url: "https://open.spotify.com/search/Tip%20Toe%20HYBS",
    previewUrl: null,
  },
  {
    id: "default_song_57",
    title: "Real Man",
    artist: "beabadoobee",
    url: "https://open.spotify.com/search/Real%20Man%20beabadoobee",
    previewUrl: null,
  },
  {
    id: "default_song_58",
    title: "Mrs Magic",
    artist: "Strawberry Guy",
    url: "https://open.spotify.com/search/Mrs%20Magic%20Strawberry%20Guy",
    previewUrl: null,
  },
  {
    id: "default_song_59",
    title: "Sweet Boy",
    artist: "Malcolm Todd",
    url: "https://open.spotify.com/search/Sweet%20Boy%20Malcolm%20Todd",
    previewUrl: null,
  },
  {
    id: "default_song_60",
    title: "Her",
    artist: "JVKE",
    url: "https://open.spotify.com/search/Her%20JVKE",
    previewUrl: null,
  },
  {
    id: "default_song_61",
    title: "Golden Hour",
    artist: "JVKE",
    url: "https://open.spotify.com/search/Golden%20Hour%20JVKE",
    previewUrl: null,
  },
  {
    id: "default_song_62",
    title: "Superpowers",
    artist: "Daniel Caesar",
    url: "https://open.spotify.com/search/Superpowers%20Daniel%20Caesar",
    previewUrl: null,
  },
  {
    id: "default_song_63",
    title: "intro (end of the world)",
    artist: "Ariana Grande",
    url: "https://open.spotify.com/search/intro%20(end%20of%20the%20world)%20Ariana%20Grande",
    previewUrl: null,
  },
  {
    id: "default_song_64",
    title: "eternal sunshine",
    artist: "Ariana Grande",
    url: "https://open.spotify.com/search/eternal%20sunshine%20Ariana%20Grande",
    previewUrl: null,
  },
  {
    id: "default_song_65",
    title: "Mr. Incorrect",
    artist: "Malcolm Todd",
    url: "https://open.spotify.com/search/Mr.%20Incorrect%20Malcolm%20Todd",
    previewUrl: null,
  },
  {
    id: "default_song_66",
    title: "2 Soon",
    artist: "keshi",
    url: "https://open.spotify.com/search/2%20Soon%20keshi",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7d/c2/aa/7dc2aa11-613f-d872-eef9-4b86ff5afee6/mzaf_14026216661466764612.plus.aac.p.m4a",
  },
  {
    id: "default_song_67",
    title: "Harvey",
    artist: "Her’s",
    url: "https://open.spotify.com/search/Harvey%20Her%E2%80%99s",
    previewUrl: null,
  },
  {
    id: "default_song_68",
    title: "Lovefool",
    artist: "The Cardigans",
    url: "https://open.spotify.com/search/Lovefool%20The%20Cardigans",
    previewUrl: null,
  },
  {
    id: "default_song_69",
    title: "From the Start",
    artist: "Laufey",
    url: "https://open.spotify.com/search/From%20the%20Start%20Laufey",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b0/8c/e1/b08ce131-3860-fdbd-43a9-dc4bf1ec78f8/mzaf_18185086236351287888.plus.aac.p.m4a",
  },
  {
    id: "default_song_70",
    title: "Siena",
    artist: "The Marías",
    url: "https://open.spotify.com/search/Siena%20The%20Mar%C3%ADas",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/94/b3/c3/94b3c3c1-4eba-4239-fa31-3d8bbea65b28/mzaf_5004823772581160721.plus.aac.p.m4a",
  },
  {
    id: "default_song_71",
    title: "Sweet",
    artist: "Cigarettes After Sex",
    url: "https://open.spotify.com/search/Sweet%20Cigarettes%20After%20Sex",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1f/56/4a/1f564a2c-ecbb-47ac-1aed-b171f48acfb8/mzaf_2289328977316131156.plus.aac.p.m4a",
  },
  {
    id: "default_song_72",
    title: "Coffee",
    artist: "beabadoobee",
    url: "https://open.spotify.com/search/Coffee%20beabadoobee",
    previewUrl: null,
  },
  {
    id: "default_song_73",
    title: "Fallen Angel",
    artist: "Jennie",
    url: "https://open.spotify.com/search/Falling%20Angle%20Jennie",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f6/a0/47/f6a04727-61aa-8667-c20d-0d032442cb56/mzaf_13307169674419050538.plus.aac.p.m4a",
  },
  {
    id: "default_song_74",
    title: "Less Than a Lover",
    artist: "Jennie",
    url: "https://open.spotify.com/search/Less%20Than%20a%20Lover%20Jennie",
    previewUrl: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e9/53/b8/e953b8de-e72a-d2f9-b416-c4c4d1281134/mzaf_14344586424514115122.plus.aac.p.m4a",
  },
  {
    id: "default_song_75",
    title: "Ghost",
    artist: "Justin Bieber",
    url: "https://open.spotify.com/search/Ghost%20Justin%20Bieber",
    previewUrl: null,
  },
  {
    id: "default_song_76",
    title: "Birds of a Feather",
    artist: "Billie Eilish",
    url: "https://open.spotify.com/search/Birds%20of%20a%20Feather%20Billie%20Eilish",
    previewUrl: null,
  },
  {
    id: "default_song_77",
    title: "Fallen Angel",
    artist: "Jennie",
    url: "https://open.spotify.com/search/Falling%20Angel%20Jennie",
    previewUrl: null,
  },
  {
    id: "default_song_78",
    title: "Die For You",
    artist: "The Weeknd",
    url: "https://open.spotify.com/search/Die%20For%20You%20The%20Weeknd",
    previewUrl: null,
  },
  {
    id: "default_song_79",
    title: "Back to Friends",
    artist: "sombr",
    url: "https://open.spotify.com/search/Back%20to%20Friends%20sombr",
    previewUrl: null,
  },
  {
    id: "default_song_80",
    title: "Dracula",
    artist: "Tame Impala",
    url: "https://open.spotify.com/search/Dracula%20Tame%20Impala",
    previewUrl: null,
  },
  {
    id: "default_song_81",
    title: "Freaked Out",
    artist: "Fat Papi",
    url: "https://open.spotify.com/search/Freaked%20Out%20Fat%20Papi",
    previewUrl: null,
  },
  {
    id: "default_song_82",
    title: "Moya",
    artist: "Lngshot",
    url: "https://open.spotify.com/search/Moya%20Lngshot",
    previewUrl: null,
  },
  {
    id: "default_song_83",
    title: "WYW My Sweetie",
    artist: "JerseyClub",
    url: "https://open.spotify.com/search/WYW%20My%20Sweetie%20JerseyClub",
    previewUrl: null,
  },
  {
    id: "default_song_84",
    title: "Let Me Know",
    artist: "JerseyClub",
    url: "https://open.spotify.com/search/Let%20Me%20Know%20JerseyClub",
    previewUrl: null,
  },
  {
    id: "default_song_85",
    title: "Petal",
    artist: "Ariana Grande",
    url: "https://open.spotify.com/search/Petal%20Ariana%20Grande",
    previewUrl: null,
  },
  {
    id: "default_song_86",
    title: "Beside You",
    artist: "keshi",
    url: "https://open.spotify.com/search/Beside%20You%20keshi",
    previewUrl: null,
  },
  {
    id: "default_song_87",
    title: "I’m in Love with You",
    artist: "The 1975",
    url: "https://open.spotify.com/search/I%E2%80%99m%20in%20Love%20with%20You%20The%201975",
    previewUrl: null,
  },
  {
    id: "default_song_88",
    title: "Somebody Else",
    artist: "The 1975",
    url: "https://open.spotify.com/search/Somebody%20Else%20The%201975",
    previewUrl: null,
  }
];

export function createDefaultWebMusic(): PlaylistItem[] {
  return DEFAULT_WEB_MUSIC.map((song) => ({ ...song }));
}

const DEFAULT_SONG_TITLE_TYPO_FIXES: Record<string, { from: string; to: string }> = {
  default_song_10: { from: "Perfềct", to: "Perfect" },
  default_song_73: { from: "Falling Angle", to: "Fallen Angel" },
  default_song_77: { from: "Falling Angel", to: "Fallen Angel" },
};

export function repairDefaultSongTitleTypos(songs: PlaylistItem[]): PlaylistItem[] {
  return songs.map((song) => {
    const fix = DEFAULT_SONG_TITLE_TYPO_FIXES[song.id];
    if (fix && song.title === fix.from) {
      return { ...song, title: fix.to };
    }
    return song;
  });
}

export function hydrateDefaultPreviews(songs: PlaylistItem[]): PlaylistItem[] {
  const repairedSongs = repairDefaultSongTitleTypos(songs);
  const byId = new Map<string, PlaylistItem>();
  const byKey = new Map<string, PlaylistItem>();
  DEFAULT_WEB_MUSIC.forEach((def) => {
    byId.set(def.id, def);
    byKey.set(`${def.title.trim().toLowerCase()}__${(def.artist || "").trim().toLowerCase()}`, def);
  });

  return repairedSongs.map((song) => {
    if (song.previewUrl && song.previewUrl.trim()) {
      return song;
    }
    const def =
      byId.get(song.id) ||
      byKey.get(`${(song.title || "").trim().toLowerCase()}__${(song.artist || "").trim().toLowerCase()}`);
    if (def?.previewUrl) {
      return { ...song, previewUrl: def.previewUrl };
    }
    return song;
  });
}

export function resolveInitialWebMusic(
  savedRaw: string | null,
  savedVersion: string | null,
  adminEdited: string | null
): {
  songs: PlaylistItem[];
  shouldPersistSongs: boolean;
  shouldMarkVersion: boolean;
  shouldClearAdminEdited: boolean;
} {
  if (savedRaw === null) {
    return {
      songs: createDefaultWebMusic(),
      shouldPersistSongs: true,
      shouldMarkVersion: true,
      shouldClearAdminEdited: true,
    };
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(savedRaw);
  } catch {
    return {
      songs: createDefaultWebMusic(),
      shouldPersistSongs: true,
      shouldMarkVersion: true,
      shouldClearAdminEdited: true,
    };
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return {
      songs: createDefaultWebMusic(),
      shouldPersistSongs: true,
      shouldMarkVersion: true,
      shouldClearAdminEdited: true,
    };
  }

  const cleanList = parsed.filter(
    (item): item is PlaylistItem =>
      Boolean(item && typeof item === "object" && typeof (item as PlaylistItem).title === "string")
  );

  if (cleanList.length === 0) {
    return {
      songs: createDefaultWebMusic(),
      shouldPersistSongs: true,
      shouldMarkVersion: true,
      shouldClearAdminEdited: true,
    };
  }

  // Upgrade old smaller localStorage playlists automatically to full 88 songs
  if (savedVersion !== DEFAULT_PLAYLIST_VERSION && cleanList.length < DEFAULT_WEB_MUSIC.length) {
    return {
      songs: createDefaultWebMusic(),
      shouldPersistSongs: true,
      shouldMarkVersion: true,
      shouldClearAdminEdited: true,
    };
  }

  // Also restore if same version got truncated without an explicit Admin edit
  if (cleanList.length < DEFAULT_WEB_MUSIC.length && adminEdited !== "1") {
    return {
      songs: createDefaultWebMusic(),
      shouldPersistSongs: true,
      shouldMarkVersion: false,
      shouldClearAdminEdited: false,
    };
  }

  return {
    songs: hydrateDefaultPreviews(cleanList),
    shouldPersistSongs: false,
    shouldMarkVersion: savedVersion !== DEFAULT_PLAYLIST_VERSION,
    shouldClearAdminEdited: false,
  };
}
