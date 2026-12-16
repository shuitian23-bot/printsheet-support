(() => {
  const panel = document.getElementById('measure')
  const width = document.getElementById('ruler')
  const height = document.getElementById('side')
  const result = document.getElementById('result')
  const number = value => {
    const t = value.trim().replace(/[０-９]/g, x=>String(x.charCodeAt(0)-65296)).replace('．','.')
    return /^[1-9]\d{0,2}(\.\d)?$/.test(t) ? Number(t) : NaN
  }
  function show(message, warning=false){
    result.dataset.state=warning?'warn':'info'
    result.textContent=message
  }
  function calculate(){
    const x=number(width.value), y=number(height.value)
    if((width.value && !(x>=50 && x<=150)) || (height.value && !(y>=63.5 && y<=190.5))){
      show('横は 50～150、縦は 63.5～190.5 の範囲で、単位を付けず小数第 1 位まで入力してください。範囲外の場合は用紙設定を確認してください。',true)
      return
    }
    if(!width.value || !height.value){
      show('横の目盛りと縦の枠を両方測ってください。')
      return
    }
    if(x===100 && y===127){
      show('測った 2 か所は指定どおりです。枠の横幅も 89 mm あるか、四隅が欠けていないか確認してください。')
      return
    }
    const rates='横 '+x.toFixed(1)+'%、縦 '+(y*100/127).toFixed(1)+'%。'
    let next
    if((x<100 && y<127) || (x>100 && y>127)){
      next=x<100?'両方向に縮小されています。「合わせる」や余白に合わせた縮小をオフにして再印刷してください。':'両方向に拡大されています。フチなし印刷や拡大設定をオフにして再印刷してください。'
    }else{
      next='縦横のずれ方が異なります。線の中心から測り直し、用紙サイズと倍率を確認してください。'
    }
    show(rates+next,true)
  }
  for(const field of [width,height])field.addEventListener('input',calculate)
  document.getElementById('example').addEventListener('click',()=>{
    width.value='97'
    height.value='123.2'
    calculate()
  })
  calculate()
  panel.hidden=false
})()
