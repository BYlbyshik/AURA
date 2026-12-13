package app.aura.music;
import org.json.*;
import java.net.URI;
final class ReleaseInfo {
 private ReleaseInfo(){}
 static int compare(String a,String b){String[] x=a.replaceFirst("^v","").split("\\."),y=b.replaceFirst("^v","").split("\\.");if(x.length!=3||y.length!=3)throw new IllegalArgumentException("Invalid version");for(int i=0;i<3;i++){int p=Integer.parseInt(x[i]),q=Integer.parseInt(y[i]);if(p!=q)return Integer.compare(p,q);}return 0;}
 static JSONObject select(JSONArray releases,String current) throws Exception {
  JSONObject result=null;
  for(int i=0;i<releases.length();i++){JSONObject r=releases.optJSONObject(i);if(r==null||r.optBoolean("draft")||r.optBoolean("prerelease"))continue;String tag=r.optString("tag_name");if(!tag.matches("v?[0-9]+\\.[0-9]+\\.[0-9]+"))continue;String version=tag.replaceFirst("^v","");if(compare(version,current)<=0)continue;String name="AURA-"+version+"-Android.apk",url="https://github.com/BYlbyshik/AURA/releases/download/"+tag+"/"+name;JSONArray assets=r.optJSONArray("assets");if(assets==null)continue;
   for(int j=0;j<assets.length();j++){JSONObject a=assets.getJSONObject(j);String digest=a.optString("digest");if(!name.equals(a.optString("name"))||!"uploaded".equals(a.optString("state"))||!url.equals(a.optString("browser_download_url"))||!digest.matches("sha256:[a-f0-9]{64}")||a.optLong("size")<=0)continue;if(result==null||compare(version,result.getString("version"))>0)result=new JSONObject().put("version",version).put("name",name).put("url",url).put("size",a.getLong("size")).put("sha256",digest.substring(7));}
  }return result;
 }
 static boolean trusted(String value){try{URI u=new URI(value);String h=u.getHost();return "https".equals(u.getScheme())&&u.getUserInfo()==null&&h!=null&&(h.equals("github.com")||h.equals("api.github.com")||h.endsWith(".githubusercontent.com"));}catch(Exception e){return false;}}
}
