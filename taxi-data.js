/* =====================================================================
 * ホーバータクシー専用のダイヤ設定（★このファイルだけ編集）
 * flightId: 例 1A-1。hoverFlightId: 対応するホーバー便の運用番号 1A。
 * 便名を推測して入力しないでください。実際の運用に基づいて登録します。
 * 設定なし・運休のホーバー便に対応するタクシーも非表示・運休表示します。
 * ===================================================================== */
const TAXI_DATA = {
  diagrams: {
    supplied_example: {
      taxi_to_nishioita: [
        { flightId: '1A-1', hoverFlightId: '1A', dep: '08:20', arr: '08:30' },
        { flightId: '2A-1', hoverFlightId: '2A', dep: '10:00', arr: '10:20' },
        { flightId: '3A-1', hoverFlightId: '3A', dep: '11:15', arr: '11:35' },
        { flightId: '4A-1', hoverFlightId: '4A', dep: '14:30', arr: '14:40' },
        { flightId: '5A-1', hoverFlightId: '5A', dep: '15:50', arr: '16:00' },
        { flightId: '6A-1', hoverFlightId: '6A', dep: '17:30', arr: '17:40' , note: '水曜日のみ運転なし' }
        // { flightId: '1A-1', hoverFlightId: '1A', dep: 'HH:MM', arr: 'HH:MM' },
      ],
      taxi_from_nishioita: [
        { flightId: '1B-1', hoverFlightId: '1B', dep: '11:00', arr: '11:20' },
        { flightId: '2B-1', hoverFlightId: '2B', dep: '12:45', arr: '12:55' },
        { flightId: '3B-1', hoverFlightId: '3B', dep: '15:15', arr: '15:25' },
        { flightId: '4B-1', hoverFlightId: '4B', dep: '17:25', arr: '17:35' },
        { flightId: '5B-1', hoverFlightId: '5B', dep: '18:35', arr: '18:45' },
        { flightId: '6B-1', hoverFlightId: '6B', dep: '20:25', arr: '20:35' , note: '水曜日のみ運転なし' }
        // { flightId: '1B-1', hoverFlightId: '1B', dep: 'HH:MM', arr: 'HH:MM' },
      ]
    }
  }
};
