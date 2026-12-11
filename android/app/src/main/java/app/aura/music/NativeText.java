package app.aura.music;
/** Small native surfaces follow the same offline language preference as the WebView. */
public final class NativeText {
 private NativeText(){}
 public static String get(String key){String language="ru";try{language=AuraApp.instance.library.settings().optString("language","ru");}catch(Exception ignored){}String[] values;
 switch(key){case "emptyWidget":values=new String[]{"Ваша музыка рядом","Ваша музыка побач","Ваша музика поруч","Your music is here","Deine Musik ist da","Votre musique est là"};break;case "open":values=new String[]{"Открыть AURA","Адкрыць AURA","Відкрити AURA","Open AURA","AURA öffnen","Ouvrir AURA"};break;default:return key;}
 int i=java.util.Arrays.asList("ru","be","uk","en","de","fr").indexOf(language);return values[Math.max(0,i)];}
}
