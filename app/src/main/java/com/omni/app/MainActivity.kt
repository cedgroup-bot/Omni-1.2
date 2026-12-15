package com.omni.app

import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val page = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(32, 32, 32, 32)
            setBackgroundColor(Color.rgb(247, 248, 250))
        }

        val title = TextView(this).apply {
            text = "Omni"
            textSize = 36f
            setTextColor(Color.rgb(24, 32, 48))
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(this).apply {
            text = "One place to get things done."
            textSize = 16f
            setTextColor(Color.rgb(91, 100, 115))
            gravity = Gravity.CENTER
            setPadding(0, 12, 0, 0)
        }

        val status = TextView(this).apply {
            text = "Your new workspace is ready."
            textSize = 14f
            setTextColor(Color.rgb(36, 112, 84))
            gravity = Gravity.CENTER
            setPadding(0, 28, 0, 0)
        }

        page.addView(title)
        page.addView(subtitle)
        page.addView(status)
        setContentView(page)
    }
}
