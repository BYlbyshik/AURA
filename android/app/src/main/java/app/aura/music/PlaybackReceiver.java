package app.aura.music;
import android.content.*;
public final class PlaybackReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent intent){PlaybackService s=PlaybackService.instance;if(s!=null)s.control(intent.getAction()==null?"toggle":intent.getAction(),0);}
}
