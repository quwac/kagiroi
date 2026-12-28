@file:Suppress("UnsafeCastFromDynamic")

package dev.quwac.kagiroi.mysql.hyperdrive

import dev.quwac.kagiroi.mysql.kotlinx.datetime.MySqlKotlinxDateTime
import dev.quwac.kagiroi.mysql.quwac.bignumber.MySqlQuwacBigNumber
import kotlinx.coroutines.test.runTest
import kotlin.test.Test

class MySqlCompatibilityIntegrationTest {
    @Test
    fun mySqlDriverContract() = runTest {
        val connectionString = mySqlTestConnectionString() ?: return@runTest
        mySqlDriverContract(
            HyperdriveMySqlDatabase(testBinding(connectionString)) {
                serverPublicKey = environmentVariable("KAGIROI_MYSQL_TEST_SERVER_PUBLIC_KEY")
                install(MySqlKotlinxDateTime)
                install(MySqlQuwacBigNumber)
            },
        )
    }
}

private fun mySqlTestConnectionString(): String? = environmentVariable("KAGIROI_MYSQL_TEST_URL")

private fun environmentVariable(name: String): String? =
    if (js("typeof process !== 'undefined'") as Boolean) js("process.env")[name] as? String else null

@Suppress("UnusedParameter")
private fun testBinding(connectionString: String): CloudflareHyperdriveBinding = js(
    "(() => { const url = new URL(connectionString); return { host: url.hostname, " +
        "user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), " +
        "database: url.pathname.slice(1), port: Number(url.port || 3306) }; })()",
).unsafeCast<CloudflareHyperdriveBinding>()
