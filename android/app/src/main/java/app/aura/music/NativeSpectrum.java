package app.aura.music;

import android.Manifest;
import android.content.pm.PackageManager;
import android.media.audiofx.Visualizer;
import org.json.JSONArray;
import org.json.JSONObject;

/** Visualises only AURA's nonzero audio session. Never opens a microphone or the global mix. */
final class NativeSpectrum {
    private final AuraApp app;
    private volatile Visualizer capture;
    private String reason="idle";
    NativeSpectrum(AuraApp app){this.app=app;}
    JSONObject status(){try{return new JSONObject().put("granted",app.checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED).put("active",capture!=null).put("reason",reason);}catch(Exception e){return new JSONObject();}}
    void start(int sessionId){
        if(capture!=null)return;
        if(app.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){close("permission");return;}
        if(sessionId<=0){close("unavailable");return;}
        Visualizer next=null;
        try{
            next=new Visualizer(sessionId);next.setEnabled(false);
            if(next.setCaptureSize(Math.min(1024,Visualizer.getCaptureSizeRange()[1]))!=Visualizer.SUCCESS)throw new IllegalStateException("Capture size unavailable");
            next.setScalingMode(Visualizer.SCALING_MODE_AS_PLAYED);
            if(next.setDataCaptureListener(new Visualizer.OnDataCaptureListener(){
                @Override public void onWaveFormDataCapture(Visualizer source,byte[] waveform,int rate){}
                @Override public void onFftDataCapture(Visualizer source,byte[] fft,int rate){
                    if(source!=capture)return;
                    try{JSONArray bands=new JSONArray();for(int value:SpectrumMath.bands(fft,rate))bands.put(value);app.emit("spectrum",new JSONObject().put("bands",bands));}catch(Exception ignored){}
                }
            },Math.min(20000,Visualizer.getMaxCaptureRate()),false,true)!=Visualizer.SUCCESS)throw new IllegalStateException("Capture callback unavailable");
            capture=next;
            if(next.setEnabled(true)!=Visualizer.SUCCESS)throw new IllegalStateException("Visualizer unavailable");
            reason="ready";app.emit("spectrumState",status());
        }catch(Exception e){capture=null;if(next!=null)try{next.release();}catch(Exception ignored){}close("unavailable");}
    }
    void close(String nextReason){
        Visualizer old=capture;capture=null;
        if(old!=null)try{old.setEnabled(false);old.release();}catch(Exception ignored){}
        if(old!=null||!reason.equals(nextReason)){reason=nextReason;try{app.emit("spectrumState",status());}catch(Exception ignored){}}
    }
}
