const fs=require('node:fs');let provider;
function setFfmpegProvider(value){provider=value;}
async function ffmpeg(){if(provider)return provider();const binary=require('ffmpeg-static');if(!binary||!fs.existsSync(binary))throw Error('Скачайте FFmpeg в Настройки → Компоненты.');return binary;}
module.exports={ffmpeg,setFfmpegProvider};

