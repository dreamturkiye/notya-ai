# Notya Local Orka Agent

Ofis bilgisayarında çalışan küçük bir Node.js agent. Yerel Orka SQL Server ile Notya arasında hesap planı ve yevmiye fişlerini senkronize eder.

## Kurulum

```bash
npm install mssql
node agent.js
```

## Ayarlar

1. Notya’da Ayarlar → Local Orka Agent sayfasına gidin.
2. SQL Server bilgilerini girin ve kaydedin.
3. Üretilen Agent Token’ı `AGENT_TOKEN` ortam değişkeni olarak veya `agent.js` içine yapıştırın.
4. SQL bilgilerini de ortam değişkeni olarak verebilirsiniz (`SQL_HOST`, `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`).

## Notlar

- Bu sürüm örnek SQL sorguları içerir. Gerçek Orka tablo ve alan isimleri ofis kurulumuna göre güncellenmelidir.
- Agent sadece ofiste çalışır; SQL şifresi Notya sunucularına gitmez.
- Excel Transfer yöntemi beta için daha hızlı ve güvenli bir alternatif olarak Ayarlar sayfasında da anlatılmıştır.
