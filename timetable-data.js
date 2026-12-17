/* ★実際のダイヤ期間・曜日・運休日は公開前に設定してください。
 * 便名 flightId により運行記録と照合します。
 * 例示コード（コメント内なので影響なし）:
 * { flightId: '1A', dep: 'HH:MM', arr: 'HH:MM', note: '備考' }
 * { id:'off', name:'運休', validFrom:'YYYY-MM-DD', validTo:'YYYY-MM-DD', priority:9, diagram:'none' }
 */
const TIMETABLE_DATA = {
  labels: { hover: 'ホーバークラフト', taxi: 'ホーバータクシー', stops: { nishioita: '西大分ターミナル', airport: '大分空港', city: '大分駅南口' } },
  display: { showTaxi: true },
  holidays: [],
  diagrams: {
    supplied_example: {
      name: '2026冬季ダイヤ',
      services: {
        hover_to_airport: [
          { flightId:'1A', dep:'08:50', arr:'09:30' },
          { flightId:'2A', dep:'10:30', arr:'11:10' },
          { flightId:'3A', dep:'11:45', arr:'12:25' },
          { flightId:'4A', dep:'15:00', arr:'15:40' },
          { flightId:'5A', dep:'16:20', arr:'17:00' },
          { flightId:'6A', dep:'18:00', arr:'18:40' , note:'水曜日のみ運転なし' }
        ],
        hover_to_nishioita: [
          { flightId:'1B', dep:'10:15', arr:'10:55' },
          { flightId:'2B', dep:'12:00', arr:'12:40' },
          { flightId:'3B', dep:'14:30', arr:'15:10' },
          { flightId:'4B', dep:'16:40', arr:'17:20' },
          { flightId:'5B', dep:'17:50', arr:'18:30' },
          { flightId:'6B', dep:'19:40', arr:'20:20' , note:'水曜日のみ運転なし' }
        ],
        // ホーバータクシーは taxi-data.js で管理します。
      }
    }
  },
  calendar: [{ id:'base', name:'2026冬季ダイヤ', validFrom:'2026-11-01', validTo:'2027-02-28', priority:1, diagram:'supplied_example' }
  ]
    // ★正しい適用期間が確認できてから有効化してください。
    // { id:'base', name:'通常ダイヤ', validFrom:'YYYY-MM-DD', validTo:'YYYY-MM-DD', priority:1, diagram:'supplied_example' }

};

/* ★時刻表プレビューの使い方
 * 適用期間が未設定の間は、URL末尾に ?preview=1 を付けると、
 * diagrams.supplied_example の便を「確認用」として表示できます。
 * これは実際の運航ダイヤの適用を意味しません。
 * 本番公開前には calendar に正しい適用期間を登録してください。
 */
