en el la tabla nov_salas esta el campo limite_comodines para saber cuantos comodines salgo


cuando un jugador se plata y otro tiene el mismo valor gana el que se planto de primero

la bolsa maldita analizar si cuando la recibo puedo enviarla la que tengo a otro

falta el cerrar el juegoy volverlo a abriar

hay momentos que le da plantarse cuando le toca el turno y sale mal despues de el jugar le da plantarse y falla

cuadno se envio els alto maldito no le llega a veces

la web no esta actualizada

se puede jugar solo ???


<?xml version="1.0" encoding="UTF-8"?>
<configuration>
    <system.webServer>
        <httpErrors errorMode="Detailed" />
        <asp scriptErrorSentToBrowser="true" />

        <staticContent>
            <remove fileExtension=".apk" />
            <mimeMap fileExtension=".apk" mimeType="application/vnd.android.package-archive" />
        </staticContent>

        <rewrite>
            <rules>
                <rule name="Socket.io Proxy" stopProcessing="true">
                    <match url="^socket.io/(.*)" />
                    <action type="Rewrite" url="http://localhost:3003/socket.io/{R:1}" />
                </rule>
                
                <rule name="Sisbas API Proxy" stopProcessing="true">
                    <match url="^sisbas/api/?(.*)" />
                    <action type="Rewrite" url="http://localhost:3003/{R:1}" />
                </rule>
            
                <rule name="Portercap API Proxy" stopProcessing="true">
                    <match url="^portercap/api/?(.*)" />
                    <action type="Rewrite" url="http://localhost:3000/{R:1}" />
                </rule>
             
                <rule name="LotoExpress API Proxy" stopProcessing="true">
                    <match url="^lotoexpress/api/?(.*)" />
                    <action type="Rewrite" url="http://localhost:3002/{R:1}" />
                </rule>
                
                <rule name="LotoExpress Socket.io Proxy" stopProcessing="true">
                    <match url="^lotoexpress/socket.io/(.*)" /> 
                    <action type="Rewrite" url="http://localhost:3002/socket.io/{R:1}" />
                </rule>
                
                <rule name="sisbas Socket.io Proxy" stopProcessing="true">
                    <match url="^sisbasweb/socket.io/(.*)" /> 
                    <action type="Rewrite" url="http://localhost:3003/socket.io/{R:1}" />
                </rule>

                <rule name="WordPress Full Rewrite" stopProcessing="true">
                    <match url="^(sisbaspage)/(.*)$" />
                    <conditions>
                        <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
                        <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
                    </conditions>
                    <action type="Rewrite" url="index.php/{R:2}" />
                </rule>
                    
                <rule name="WordPress LotoExpressPage Rewrite" stopProcessing="true">
                    <match url="^(lotoexpresspage)/(.*)$" />
                    <conditions>
                        <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
                        <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
                    </conditions>
                    <action type="Rewrite" url="index.php/{R:2}" />
                </rule>

                <rule name="Flutter LotoExpress Routing" stopProcessing="true">
                    <match url="^lotoexpress/(.*)" /> 
                    <conditions logicalGrouping="MatchAll">
                        <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
                        <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
                        <add input="{R:1}" pattern="\.(js|json|css|png|jpg|jpeg|gif|ico|svg|wasm|apk)$" negate="true" />
                    </conditions>
                    <action type="Rewrite" url="/lotoexpress/index.html" />
                </rule>        

                <rule name="sisbas Routing" stopProcessing="true">
                    <match url="^sisbasweb/(.*)" /> 
                    <conditions logicalGrouping="MatchAll">
                        <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
                        <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
                        <add input="{R:1}" pattern="\.(js|json|css|png|jpg|jpeg|gif|ico|svg|wasm)$" negate="true" />
                    </conditions>
                    <action type="Rewrite" url="/sisbasweb/index.html" />
                </rule>                        
            </rules>
        </rewrite>
    </system.webServer>
    <system.web>
        <customErrors mode="Off" />
    </system.web>
</configuration>
