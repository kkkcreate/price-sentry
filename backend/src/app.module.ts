import { Module } from '@nestjs/common'
import { AppController } from './app.controller'
import { ProductsController } from './products/products.controller'
import { ProductResolver } from './products/product-resolver'
import { PublicHttpClient } from './products/public-http'
import { DataokeProvider } from './products/dataoke'

@Module({ controllers: [AppController, ProductsController], providers: [ProductResolver, PublicHttpClient, DataokeProvider] })
export class AppModule {}
