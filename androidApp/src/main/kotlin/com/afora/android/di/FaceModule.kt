package com.afora.android.di

import android.content.Context
import com.afora.android.face.FaceEmbedder
import com.afora.android.face.HiltOnDeviceFaceMatcher
import com.afora.android.face.TfliteFaceEmbedder
import com.afora.shared.face.FaceModelContract
import dagger.Module
import dagger.Provides
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@EntryPoint
@InstallIn(SingletonComponent::class)
interface FaceEntryPoint {
    fun faceEmbedder(): FaceEmbedder
    fun faceMatcher(): HiltOnDeviceFaceMatcher
}

@Module
@InstallIn(SingletonComponent::class)
object FaceModule {

    private const val MODEL_ASSET_NAME = "mobilefacenet.tflite"

    @Provides
    @Singleton
    fun provideFaceModelContract(): FaceModelContract = FaceModelContract.MOBILEFACENET_112_192_V1

    @Provides
    @Singleton
    fun provideFaceEmbedder(
        @ApplicationContext context: Context,
        contract: FaceModelContract
    ): FaceEmbedder = TfliteFaceEmbedder(
        assets = context.assets,
        assetName = MODEL_ASSET_NAME,
        contract = contract
    )

    @Provides
    @Singleton
    fun provideOnDeviceFaceMatcher(
        embedder: FaceEmbedder,
        contract: FaceModelContract
    ): HiltOnDeviceFaceMatcher = HiltOnDeviceFaceMatcher(
        embedder = embedder,
        contract = contract
    )
}
